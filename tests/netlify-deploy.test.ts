// ADR-0054 — Netlify as an alternative deploy target (docs/operations/deploy-netlify.md).
// Pure tests: no DB, no server.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { resolveBuildInfo, resolveDeployPlatform } from '../src/config/resolve-build-info.mjs';
import { getClientIp } from '../src/lib/rate-limit.js';
import { config as netlifyCronConfig, resolveCronTarget } from '../netlify/functions/cleanup-orphan-uploads.mjs';
import { config as netlifyDailyNewsConfig, resolveBackgroundTarget as resolveDailyNewsBackground } from '../netlify/functions/daily-3d-news.mjs';
import { resolveCronTarget as resolveDailyNewsTarget, runDailyNewsBackground } from '../netlify/functions/daily-3d-news-run-background.mjs';
import { config as netlifyTrendConfig, resolveCronTarget as resolveTrendTarget } from '../netlify/functions/trend-snapshots.mjs';
import { failingSecurityHeaders, versionPayloadError } from '../scripts/deploy/smoke-netlify.mjs';
import { securityHeaders } from '../next.config.mjs';

test('Phase 51 smoke: security-header check accepts exactly what next.config.mjs sends', () => {
  const sent = Object.fromEntries(securityHeaders.map(({ key, value }) => [key.toLowerCase(), value]));
  assert.deepEqual(failingSecurityHeaders(sent), []);
  assert.deepEqual(failingSecurityHeaders({ ...sent, 'x-frame-options': null }), ['x-frame-options']);
});

test('Phase 51 smoke: /api/version payload must carry a real commit', () => {
  assert.equal(versionPayloadError({ version: '1.0.0', channel: 'preview', commit: 'a'.repeat(40) }), null);
  assert.match(versionPayloadError({ version: '1.0.0', channel: 'preview', commit: 'unknown' }) ?? '', /unknown/);
  assert.match(versionPayloadError({ version: '1.0.0', channel: 'staging', commit: 'a'.repeat(40) }) ?? '', /channel/);
  assert.equal(versionPayloadError(null), 'not a JSON object');
});

const SHA = 'a1b2c3d4e5f60718293a4b5c6d7e8f9012345678';

test('platform is decided by the build host, Vercel first, otherwise "other"', () => {
  assert.equal(resolveDeployPlatform({ VERCEL: '1' }), 'vercel');
  assert.equal(resolveDeployPlatform({ VERCEL_ENV: 'preview' }), 'vercel');
  assert.equal(resolveDeployPlatform({ NETLIFY: 'true' }), 'netlify');
  assert.equal(resolveDeployPlatform({ NETLIFY: 'false' }), 'other');
  assert.equal(resolveDeployPlatform({}), 'other');
});

test('Netlify CONTEXT maps to the build channel; APP_CHANNEL / VERCEL_ENV still win', () => {
  const v = '1.0.0';
  assert.equal(resolveBuildInfo({ env: { NETLIFY: 'true', CONTEXT: 'production' }, version: v }).channel, 'production');
  assert.equal(resolveBuildInfo({ env: { NETLIFY: 'true', CONTEXT: 'deploy-preview' }, version: v }).channel, 'preview');
  assert.equal(resolveBuildInfo({ env: { NETLIFY: 'true', CONTEXT: 'branch-deploy' }, version: v }).channel, 'preview');
  assert.equal(resolveBuildInfo({ env: { NETLIFY: 'true', CONTEXT: 'dev' }, version: v }).channel, 'development');
  assert.equal(resolveBuildInfo({ env: { CONTEXT: 'production' }, version: v }).channel, 'development', 'CONTEXT is ignored off Netlify');
  assert.equal(resolveBuildInfo({ env: { NETLIFY: 'true', CONTEXT: 'production', APP_CHANNEL: 'preview' }, version: v }).channel, 'preview');
});

test('Netlify COMMIT_REF is used after the deploy-script and Vercel SHAs, before local git', () => {
  const git = () => 'f'.repeat(40);
  assert.equal(resolveBuildInfo({ env: { COMMIT_REF: SHA }, version: '1.0.0', readGitSha: git }).commit, SHA);
  assert.equal(resolveBuildInfo({ env: { APP_COMMIT_SHA: 'b'.repeat(40), COMMIT_REF: SHA }, version: '1.0.0', readGitSha: git }).commit, 'b'.repeat(40));
});

test('client IP on Netlify comes ONLY from x-nf-client-connection-ip', () => {
  const spoofed = { 'x-real-ip': '203.0.113.5', 'x-forwarded-for': '198.51.100.7' };
  assert.equal(getClientIp(new Headers({ ...spoofed, 'x-nf-client-connection-ip': '192.0.2.10' }), 'netlify'), 'v4:192.0.2.10');
  assert.equal(getClientIp(new Headers(spoofed), 'netlify'), 'unknown', 'client-sent headers are never trusted on Netlify');
});

test('off Netlify, x-nf-client-connection-ip is attacker-controlled and ignored', () => {
  const headers = new Headers({ 'x-nf-client-connection-ip': '192.0.2.10', 'x-real-ip': '203.0.113.5' });
  assert.equal(getClientIp(headers, 'vercel'), 'v4:203.0.113.5');
  assert.equal(getClientIp(headers, 'other'), 'v4:203.0.113.5');
  assert.equal(getClientIp(new Headers({ 'x-nf-client-connection-ip': '192.0.2.10' }), 'vercel'), 'unknown');
});

test('Netlify scheduled cleanup keeps the exact vercel.json cron schedule and path', () => {
  const vercel = JSON.parse(readFileSync('vercel.json', 'utf8')) as { crons: { path: string; schedule: string }[] };
  // Vercel Hobby plan hard-caps projects at 2 cron jobs (ADR-0061); trend snapshots piggyback on cleanup-orphan-uploads on Vercel.
  assert.ok(vercel.crons.length <= 2, `vercel.json has ${vercel.crons.length} crons; Vercel Hobby allows at most 2`);

  const cron = vercel.crons.find((entry) => entry.path === '/api/cron/cleanup-orphan-uploads');
  assert.ok(cron, 'vercel.json cron entry missing');
  assert.equal(netlifyCronConfig.schedule, cron.schedule);
  assert.equal(resolveCronTarget({ URL: 'https://basa3d.netlify.app' }), `https://basa3d.netlify.app${cron.path}`);

  const newsCron = vercel.crons.find((entry) => entry.path === '/api/cron/daily-3d-news');
  assert.ok(newsCron, 'vercel.json daily-3d-news cron entry missing');
  assert.equal(netlifyDailyNewsConfig.schedule, newsCron.schedule);
  assert.equal(resolveDailyNewsTarget({ URL: 'https://basa3d.netlify.app' }), `https://basa3d.netlify.app${newsCron.path}`);

  // ADR-0063: Netlify keeps its standalone trend-snapshots scheduled function (smaller batch for 30s limit).
  assert.equal(netlifyTrendConfig.schedule, '30 3 * * *');
  assert.equal(resolveTrendTarget({ URL: 'https://basa3d.netlify.app' }), 'https://basa3d.netlify.app/api/cron/trend-snapshots?limit=15&budgetMs=20000');
  assert.equal(resolveTrendTarget({}), null);
});

// Phase 54.1 D4: the scheduled function (30s limit) only dispatches the background function.
test('Netlify daily news: scheduled fn targets the background fn, which fails closed without CRON_SECRET', async () => {
  assert.equal(
    resolveDailyNewsBackground({ URL: 'https://basa3d.netlify.app', NEXT_PUBLIC_SITE_URL: 'https://basa3d.vn' }),
    'https://basa3d.netlify.app/.netlify/functions/daily-3d-news-run-background',
  );
  assert.equal(resolveDailyNewsBackground({}), null);

  const env = { CRON_SECRET: 'background-test-secret-0123456789', URL: 'https://basa3d.netlify.app' };
  const calls: string[] = [];
  const fakeFetch = (async (url: string) => {
    calls.push(String(url));
    return new Response('{"status":"CREATED"}', { status: 200 });
  }) as typeof fetch;

  const noAuth = await runDailyNewsBackground(new Request('https://x/', { method: 'POST' }), env, fakeFetch);
  assert.equal(noAuth.status, 401);
  const wrong = await runDailyNewsBackground(new Request('https://x/', { method: 'POST', headers: { authorization: 'Bearer wrong-secret-0123456789' } }), env, fakeFetch);
  assert.equal(wrong.status, 401);
  const noSecret = await runDailyNewsBackground(new Request('https://x/', { method: 'POST', headers: { authorization: 'Bearer ' } }), { URL: env.URL }, fakeFetch);
  assert.equal(noSecret.status, 401);
  assert.equal(calls.length, 0, 'unauthorized requests must never reach the cron route');

  const ok = await runDailyNewsBackground(new Request('https://x/', { method: 'POST', headers: { authorization: `Bearer ${env.CRON_SECRET}` } }), env, fakeFetch);
  assert.equal(ok.status, 200);
  assert.deepEqual(calls, ['https://basa3d.netlify.app/api/cron/daily-3d-news']);
});

test('cron target prefers the canonical site URL and fails closed when nothing is configured', () => {
  assert.equal(
    resolveCronTarget({ NEXT_PUBLIC_SITE_URL: 'https://basa3d.vn', URL: 'https://basa3d.netlify.app' }),
    'https://basa3d.vn/api/cron/cleanup-orphan-uploads',
  );
  assert.equal(resolveCronTarget({}), null);
  assert.equal(resolveCronTarget({ URL: 'not a url' }), null);
});

test('netlify.toml pins Node 22 and the Next.js build output', () => {
  const toml = readFileSync('netlify.toml', 'utf8');
  assert.match(toml, /command\s*=\s*"npm run build"/);
  assert.match(toml, /publish\s*=\s*"\.next"/);
  assert.match(toml, /NODE_VERSION\s*=\s*"22"/);
});
