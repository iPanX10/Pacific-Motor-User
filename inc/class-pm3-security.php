<?php
/**
 * Pacific Motor 3 — Security, Validation, Private Uploads & State Machine
 *
 * @package Pacific_Motor_3
 */

if (!defined('ABSPATH')) {
    exit;
}

class PM3_Security {
    const MAX_UPLOAD_BYTES = 5242880; // 5 MB

    public static function can_manage_showroom() {
        return is_user_logged_in() && (current_user_can('pm3_manage_showroom') || current_user_can('manage_options'));
    }

    public static function normalize_phone($phone) {
        $digits = preg_replace('/[^0-9]/', '', (string) $phone);
        if (strpos($digits, '62') === 0) {
            $digits = '0' . substr($digits, 2);
        }
        return $digits;
    }

    public static function is_valid_id_phone($phone) {
        $norm = self::normalize_phone($phone);
        return (bool) preg_match('/^08[1-9][0-9]{7,11}$/', $norm);
    }

    public static function is_valid_nik($nik) {
        $digits = preg_replace('/[^0-9]/', '', (string) $nik);
        return (bool) preg_match('/^[0-9]{16}$/', $digits);
    }

    public static function mask_nik($nik) {
        $digits = preg_replace('/[^0-9]/', '', (string) $nik);
        if (strlen($digits) !== 16) {
            return '';
        }
        return substr($digits, 0, 4) . '********' . substr($digits, -4);
    }

    public static function hash_nik($nik) {
        $digits = preg_replace('/[^0-9]/', '', (string) $nik);
        return hash_hmac('sha256', $digits, wp_salt('auth'));
    }

    /**
     * Explicit booking state machine — prevents invalid wraparound (e.g., Selesai -> Baru).
     */
    public static function allowed_booking_transitions($current) {
        $map = array(
            'Baru'                => array('Menunggu Verifikasi', 'Dalam Proses', 'Dibatalkan'),
            'Menunggu Verifikasi' => array('Dalam Proses', 'Dikonfirmasi', 'Dibatalkan'),
            'Dalam Proses'        => array('Dikonfirmasi', 'Selesai', 'Dibatalkan'),
            'Dikonfirmasi'        => array('Selesai', 'Dibatalkan'),
            'Selesai'             => array(),
            'Dibatalkan'          => array(),
        );
        return isset($map[$current]) ? $map[$current] : array();
    }

    public static function allowed_tradein_transitions($current) {
        $map = array(
            'Baru'                => array('Inspeksi Dijadwalkan', 'Sudah Ditaksir', 'Ditolak'),
            'Inspeksi Dijadwalkan'=> array('Sudah Ditaksir', 'Ditolak'),
            'Sudah Ditaksir'      => array('Disetujui', 'Ditolak'),
            'Disetujui'           => array('Selesai', 'Ditolak'),
            'Selesai'             => array(),
            'Ditolak'             => array(),
        );
        return isset($map[$current]) ? $map[$current] : array();
    }

    /**
     * Simple IP-based transient rate limiter for public write/track endpoints.
     */
    public static function check_rate_limit($bucket, $max_requests = 12, $window_seconds = 60) {
        $ip = isset($_SERVER['REMOTE_ADDR']) ? sanitize_text_field(wp_unslash($_SERVER['REMOTE_ADDR'])) : '0.0.0.0';
        $key = 'pm3_rl_' . md5($bucket . '|' . $ip);
        $count = (int) get_transient($key);
        if ($count >= $max_requests) {
            return new WP_Error('pm3_rate_limited', 'Terlalu banyak permintaan. Mohon tunggu sebentar lalu coba lagi.', array('status' => 429));
        }
        set_transient($key, $count + 1, $window_seconds);
        return true;
    }

    public static function private_upload_dir() {
        $up = wp_upload_dir();
        $dir = trailingslashit($up['basedir']) . 'pm3-private';
        if (!file_exists($dir)) {
            wp_mkdir_p($dir);
        }
        $htaccess = $dir . '/.htaccess';
        if (!file_exists($htaccess)) {
            @file_put_contents($htaccess, "Order deny,allow\nDeny from all\n<IfModule mod_authz_core.c>\nRequire all denied\n</IfModule>\n");
        }
        $index = $dir . '/index.php';
        if (!file_exists($index)) {
            @file_put_contents($index, "<?php\n// Silence is golden.\n");
        }
        return $dir;
    }

    /**
     * Securely validate & save uploaded customer document/photo into non-public storage.
     */
    public static function save_private_upload($file_arr, $prefix = 'doc') {
        if (empty($file_arr) || empty($file_arr['name'])) {
            return '';
        }
        if (!empty($file_arr['error']) && $file_arr['error'] !== UPLOAD_ERR_OK) {
            return new WP_Error('pm3_upload_error', 'Gagal mengunggah file (error code ' . (int) $file_arr['error'] . ').', array('status' => 400));
        }
        if ((int) $file_arr['size'] > self::MAX_UPLOAD_BYTES) {
            return new WP_Error('pm3_upload_too_large', 'Ukuran file melebihi batas maksimal 5 MB.', array('status' => 400));
        }

        $allowed_mimes = array(
            'jpg'  => 'image/jpeg',
            'jpeg' => 'image/jpeg',
            'png'  => 'image/png',
            'webp' => 'image/webp',
            'pdf'  => 'application/pdf',
        );

        $checked = wp_check_filetype_and_ext($file_arr['tmp_name'], $file_arr['name'], $allowed_mimes);
        if (empty($checked['ext']) || empty($checked['type'])) {
            return new WP_Error('pm3_upload_invalid_type', 'Format file tidak didukung. Gunakan JPG, PNG, WebP, atau PDF.', array('status' => 400));
        }

        if (function_exists('finfo_open')) {
            $finfo = finfo_open(FILEINFO_MIME_TYPE);
            $real_mime = $finfo ? finfo_file($finfo, $file_arr['tmp_name']) : '';
            if ($finfo) {
                finfo_close($finfo);
            }
            if ($real_mime && !in_array($real_mime, array_values($allowed_mimes), true)) {
                return new WP_Error('pm3_upload_mime_mismatch', 'Konten file tidak sesuai dengan ekstensi yang diizinkan.', array('status' => 400));
            }
        }

        $dir = self::private_upload_dir();
        $safe_name = sanitize_file_name($prefix . '-' . gmdate('YmdHis') . '-' . wp_generate_password(8, false, false) . '.' . $checked['ext']);
        $dest = trailingslashit($dir) . $safe_name;

        if (!@move_uploaded_file($file_arr['tmp_name'], $dest)) {
            // Fallback for PHPUnit/local copy if not an SAPI upload
            if (!@copy($file_arr['tmp_name'], $dest)) {
                return new WP_Error('pm3_upload_save_failed', 'Gagal menyimpan file ke penyimpanan privat.', array('status' => 500));
            }
        }

        return $safe_name;
    }

    /** Remove a previously saved private file when its related DB write fails. */
    public static function delete_private_upload($filename) {
        $name = basename(sanitize_file_name((string) $filename));
        if ($name === '') {
            return;
        }
        $path = trailingslashit(self::private_upload_dir()) . $name;
        if (is_file($path)) {
            @unlink($path);
        }
    }
}
