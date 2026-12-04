import { randomUUID } from 'node:crypto';
import { test, expect, type Page } from '@playwright/test';
import { configureTestEnvironment } from '../tests/helpers/test-environment';
import { createClient } from '@supabase/supabase-js';
import { Client } from 'pg';

configureTestEnvironment();

const email = `e2e-trend-${randomUUID().slice(0, 8)}@example.com`;
const password = 'e2e-trend-password-123';
let userId: string;
const TEST_SHORTLIST_URL = 'https://www.thingiverse.com/thing:3158246';

test.beforeAll(async () => {
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data, error } = await supabase.auth.admin.createUser({ email, password, email_confirm: true });
  if (error || !data.user) throw error ?? new Error('createUser returned no user');
  userId = data.user.id;

  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    await client.query('insert into staff_profiles (id, full_name, role, is_active) values ($1, $2, $3, true)', [
      userId,
      'E2E Trend Staff',
      'OWNER',
    ]);
    await client.query('delete from trend_watch_items where source_url = $1', [TEST_SHORTLIST_URL]);
  } finally {
    await client.end();
  }
});

test.afterAll(async () => {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    await client.query('delete from trend_watch_items where source_url = $1', [TEST_SHORTLIST_URL]);
    await client.query('delete from staff_profiles where id = $1', [userId]);
  } finally {
    await client.end();
  }
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  await supabase.auth.admin.deleteUser(userId);
});

async function login(page: Page) {
  await page.goto('/basaadmin/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Mật khẩu').fill(password);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await page.waitForURL('**/basaadmin/dashboard');
}

test('unauthenticated requests to clips APIs are rejected with 401', async ({ request }) => {
  const listRes = await request.get('/api/admin/trend-hunter/clips');
  expect(listRes.status()).toBe(401);

  const mediaRes = await request.get('/api/admin/trend-hunter/clips/media?slug=keychain-custom-plate&kind=video');
  expect(mediaRes.status()).toBe(401);

  const syncRes = await request.post('/api/admin/trend-hunter/clips/sync', { data: { slug: 'keychain-custom-plate' } });
  expect(syncRes.status()).toBe(401);
});

test('admin can browse seasonal shortlist, filter NC vs commercial, save to Watchlist, and stream 9:16 clips', async ({
  page,
}) => {
  await login(page);
  await page.goto('/basaadmin/trend-hunter');

  // 1. Default tab: Mẫu Xu Hướng (24)
  await expect(page.getByRole('heading', { name: /Mẫu in 3D theo trend/i })).toBeVisible();
  await expect(page.getByText('12 bán được')).toBeVisible();
  await expect(page.getByText('12 tham khảo NC')).toBeVisible();

  // Filter NC models — commercial sell button must be locked
  await page.getByRole('button', { name: /Tham khảo NC \(12\)/ }).click();
  await expect(page.getByText('Khóa bán (NC)').first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Đăng bán' })).toHaveCount(0);

  // Filter commercial models + search CC0 dragon -> 1-click Watchlist
  await page.getByRole('button', { name: /Được bán \(12\)/ }).click();
  await page.getByPlaceholder(/Tìm tên mẫu/i).fill('Lung Oriental Articulated Dragon');
  await expect(page.getByText('Lung Oriental Articulated Dragon')).toBeVisible();
  await page.getByRole('button', { name: 'Watchlist' }).first().click();
  await expect(page.getByRole('button', { name: /Trong Watchlist/i })).toBeVisible();

  // 2. Switch to Kho Clip (11)
  await page.getByRole('button', { name: /Kho Clip \(11\)/ }).click();
  await expect(page).toHaveURL(/\?tab=clips/);
  await expect(page.getByText(/Thư Viện Clip Xu Hướng/i)).toBeVisible();

  // Verify HTTP 206 Range streaming & attachment download through authenticated browser context
  const rangeRes = await page.request.get(
    '/api/admin/trend-hunter/clips/media?slug=keychain-custom-plate&kind=video',
    { headers: { Range: 'bytes=0-1023' } },
  );
  expect(rangeRes.status()).toBe(206);
  expect(rangeRes.headers()['accept-ranges']).toBe('bytes');
  expect((await rangeRes.body()).byteLength).toBe(1024);

  const downloadRes = await page.request.get(
    '/api/admin/trend-hunter/clips/media?slug=keychain-custom-plate&kind=video&download=1',
    { headers: { Range: 'bytes=0-63' } },
  );
  expect(downloadRes.status()).toBe(206);
  expect(downloadRes.headers()['content-disposition']).toContain('attachment');

  const traversalRes = await page.request.get('/api/admin/trend-hunter/clips/media?slug=../etc/passwd&kind=video');
  expect(traversalRes.status()).toBe(400);

  // Open modal for custom plate clip & verify <video> loads metadata
  await page.getByRole('button', { name: /Xem clip MÓC KHÓA BIỂN SỐ XE/i }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  const video = dialog.locator('video');
  await expect(video).toBeVisible();
  await expect
    .poll(async () => video.evaluate((el: HTMLVideoElement) => el.readyState))
    .toBeGreaterThanOrEqual(1);

  // Close modal and verify mobile layout has no horizontal overflow
  await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 390, height: 844 });
  const overflowClips = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflowClips).toBeLessThanOrEqual(2);

  await page.getByRole('button', { name: /Mẫu Xu Hướng/i }).click();
  const overflowShortlist = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflowShortlist).toBeLessThanOrEqual(2);
});
