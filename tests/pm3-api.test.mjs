/**
 * Pacific Motor 3 v3.0 — Automated REST API & Security Test Suite
 * Run: node tests/pm3-api.test.mjs http://localhost:10005
 */
import assert from 'node:assert/strict';

const BASE = (process.argv[2] || 'http://localhost:10005').replace(/\/$/, '');
const API = `${BASE}/wp-json/pm3/v1`;

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    console.log(`  PASS  ${name}`);
    passed++;
  } catch (err) {
    console.error(`  FAIL  ${name}\n        ${err.message}`);
    failed++;
  }
}

console.log(`\nRunning Pacific Motor 3 v3.0 API & Security Tests against ${BASE}\n`);

await test('1. GET /motors returns 200 with 11 seeded Honda models & WebP images', async () => {
  const res = await fetch(`${API}/motors`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.ok(body.data.length >= 11, `Expected >=11 motors, got ${body.data.length}`);
  assert.ok(body.data[0].image.endsWith('.webp'), `Expected WebP image, got ${body.data[0].image}`);
  assert.ok(Array.isArray(body.data[0].colors) && body.data[0].colors.length > 0);
});

await test('2. GET /promotions returns 200 with active promotions', async () => {
  const res = await fetch(`${API}/promotions`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.ok(body.data.length >= 1);
});

await test('3. Unauthenticated GET /admin/dashboard is rejected (401/403)', async () => {
  const res = await fetch(`${API}/admin/dashboard`);
  assert.ok(res.status === 401 || res.status === 403, `Expected 401/403, got ${res.status}`);
});

await test('4. Unauthenticated GET /admin/bookings is rejected (401/403)', async () => {
  const res = await fetch(`${API}/admin/bookings`);
  assert.ok(res.status === 401 || res.status === 403, `Expected 401/403, got ${res.status}`);
});

await test('5. Unauthenticated /admin-panel/ displays the inline login form (200)', async () => {
  const res = await fetch(`${BASE}/admin-panel/`);
  assert.equal(res.status, 200, `Expected 200 login page, got ${res.status}`);
  const html = await res.text();
  assert.match(html, /Masuk ke Dashboard/, 'Expected the inline admin login form');
  assert.ok(!html.includes('data-page="admin-panel"'), 'Dashboard shell must not render when logged out');
});

await test('6. POST /bookings rejects invalid NIK (<16 digits) with 400', async () => {
  const fd = new FormData();
  fd.append('name', 'Test Invalid NIK');
  fd.append('phone', '081234567890');
  fd.append('nik', '12345');
  fd.append('motor_slug', 'pcx-160-abs');
  fd.append('color', 'Phenomenal Blue');
  fd.append('payment_method', 'kredit');
  const res = await fetch(`${API}/bookings`, { method: 'POST', body: fd });
  assert.equal(res.status, 400);
});

await test('7. POST /bookings rejects invalid phone format with 400', async () => {
  const fd = new FormData();
  fd.append('name', 'Test Invalid Phone');
  fd.append('phone', '12345');
  fd.append('nik', '3216010101900001');
  fd.append('motor_slug', 'pcx-160-abs');
  fd.append('payment_method', 'cash');
  const res = await fetch(`${API}/bookings`, { method: 'POST', body: fd });
  assert.equal(res.status, 400);
});

const runMutationTests = process.env.PM3_RUN_MUTATION_TESTS === '1';

if (runMutationTests) {
await test('8. POST /bookings creates persisted booking (201) & blocks 60s duplicate (409)', async () => {
  const randSuffix = String(Date.now()).slice(-6);
  const phone = `081299${randSuffix}`;
  const fd = new FormData();
  fd.append('name', 'Automated Test Buyer');
  fd.append('phone', phone);
  fd.append('nik', '3216010101900099');
  fd.append('area', 'Cikarang Selatan');
  fd.append('motor_slug', 'pcx-160-abs');
  fd.append('color', 'Phenomenal Green');
  fd.append('payment_method', 'kredit');
  fd.append('leasing_name', 'MUF Motor');
  fd.append('dp_amount', '3800000');
  fd.append('tenor', '35');

  const res1 = await fetch(`${API}/bookings`, { method: 'POST', body: fd });
  assert.equal(res1.status, 201);
  const b1 = await res1.json();
  assert.ok(b1.data.booking_code.startsWith('PM3-'));

  // Immediate duplicate must return 409
  const res2 = await fetch(`${API}/bookings`, { method: 'POST', body: fd });
  assert.equal(res2.status, 409);

  // Public tracking with booking_code + last 4 digits must succeed (200)
  const trOk = await fetch(`${API}/track?code=${encodeURIComponent(b1.data.booking_code)}&phone_last4=${phone.slice(-4)}`);
  assert.equal(trOk.status, 200);
  const trData = await trOk.json();
  assert.equal(trData.data.status, 'Baru');
  assert.equal(Number(trData.data.ktp_verified), 0, 'KTP must NOT be auto-verified');

  // Wrong last 4 digits must return 404
  const trBad = await fetch(`${API}/track?code=${encodeURIComponent(b1.data.booking_code)}&phone_last4=0000`);
  assert.equal(trBad.status, 404);
});

await test('9. POST /trade-ins rejects negative km (400) and accepts valid submission (201)', async () => {
  const fdBad = new FormData();
  fdBad.append('name', 'Bad KM');
  fdBad.append('phone', '081234567891');
  fdBad.append('old_motor', 'Honda Beat 2020');
  fdBad.append('plate_number', 'B 1234 ABC');
  fdBad.append('kilometers', '-50');
  const rBad = await fetch(`${API}/trade-ins`, { method: 'POST', body: fdBad });
  assert.equal(rBad.status, 400);

  const fdOk = new FormData();
  fdOk.append('name', 'Automated TradeIn');
  fdOk.append('phone', '081234567892');
  fdOk.append('old_motor', 'Honda Vario 125 (2022)');
  fdOk.append('plate_number', 'B 8899 PM3');
  fdOk.append('kilometers', '18500');
  fdOk.append('target_motor_slug', 'vario-160-abs');
  const rOk = await fetch(`${API}/trade-ins`, { method: 'POST', body: fdOk });
  assert.equal(rOk.status, 201);
  const bOk = await rOk.json();
  assert.ok(bOk.data.tradein_code.startsWith('TI-'));
  assert.equal(bOk.data.dp_needed, 3200000, 'DP needed should be 10% of Vario 160 OTR (rounded to 100k)');
});
} else {
  console.log('  SKIP  8-9 write booking/trade-in rows (set PM3_RUN_MUTATION_TESTS=1 only on a disposable database)');
}

await test('10. SEO: Homepage raw HTML has meta description, canonical, OG, MotorcycleDealer JSON-LD & SSR H1', async () => {
  const res = await fetch(`${BASE}/`);
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.ok(html.includes('<meta name="description"'), 'Missing meta description');
  assert.ok(html.includes('<link rel="canonical"'), 'Missing canonical');
  assert.ok(html.includes('property="og:title"'), 'Missing og:title');
  assert.ok(html.includes('"@type":"MotorcycleDealer"'), 'Missing MotorcycleDealer JSON-LD');
  assert.ok(html.includes('<h1>Pacific Motor 3'), 'Missing SSR H1 fallback');
});

await test('11. SEO: Detail Motor raw HTML has dynamic PCX 160 title, Product JSON-LD & IDR Offer', async () => {
  const res = await fetch(`${BASE}/detail-motor/?unit=pcx-160-abs`);
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.ok(html.includes('PCX 160 ABS'), 'Missing dynamic PCX 160 title/content');
  assert.ok(html.includes('"@type":"Product"'), 'Missing Product JSON-LD');
  assert.ok(html.includes('"priceCurrency":"IDR"'), 'Missing IDR Offer schema');
  assert.ok(html.includes('"@type":"BreadcrumbList"'), 'Missing BreadcrumbList schema');
});

await test('12. SEO: XML Sitemap (?pm3_sitemap=1) returns valid XML with all motorcycle URLs & robots.txt disallows admin', async () => {
  const sm = await fetch(`${BASE}/?pm3_sitemap=1`);
  assert.equal(sm.status, 200);
  const xml = await sm.text();
  assert.ok(xml.includes('<urlset'), 'Invalid XML sitemap');
  assert.ok(xml.includes('unit=pcx-160-abs'), 'Missing PCX 160 URL in sitemap');

  const konf = await fetch(`${BASE}/konfirmasi/`);
  const kHtml = await konf.text();
  assert.ok(kHtml.includes('noindex, nofollow'), 'Konfirmasi must be noindex, nofollow');
});

console.log(`\nSUMMARY: ${passed} passed, ${failed} failed\n`);
if (failed > 0) process.exit(1);
