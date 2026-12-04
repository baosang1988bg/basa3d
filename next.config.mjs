import createNextIntlPlugin from 'next-intl/plugin';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolveBuildInfo, resolveDeployPlatform } from './src/config/resolve-build-info.mjs';
import { handbookRedirects } from './src/config/handbook-redirects.mjs';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

// Must match themeBootstrapScript in src/lib/theme-script.ts. A focused test guards drift.
const themeBootstrapSha256 = 'juHZOERlE4qisK7x2nBcrg1t1koqMPODe+dy9NfUa0s=';
const contentSecurityPolicyReportOnly = [
  "default-src 'self'",
  // 'wasm-unsafe-eval': Phase 45 Organizer compiles manifold-3d's WebAssembly inside a Web Worker.
  `script-src 'self' 'sha256-${themeBootstrapSha256}' 'wasm-unsafe-eval' https://www.googletagmanager.com`,
  "worker-src 'self' blob:",
  "style-src 'self' 'unsafe-inline'",
  // Phase 54.2: hotlinked news-source preview images + YouTube thumbnails (admin review).
  "img-src 'self' data: blob: https://*.supabase.co https://img.vietqr.io https://*.bblmw.com https://image.makerworld.com https://3dprintingindustry.com https://*.3dprintingindustry.com https://all3dp.com https://*.all3dp.com https://hackaday.com https://*.hackaday.com https://*.wp.com https://i.ytimg.com https://media.printables.com https://cdn.thingiverse.com",
  // Phase 54.2: YouTube embeds in blog posts (privacy-enhanced domain only).
  "frame-src https://www.youtube-nocookie.com",
  // Trend Clips Viewer: allow local Range streaming + signed Supabase Storage video URLs.
  "media-src 'self' https://*.supabase.co blob:",
  "font-src 'self' data:",
  "connect-src 'self' https://*.supabase.co https://www.google-analytics.com https://*.google-analytics.com",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

export const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Content-Security-Policy-Report-Only', value: contentSecurityPolicyReportOnly },
];

const supabaseHostname = (() => {
  try {
    return process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname : null;
  } catch {
    return null;
  }
})();

// Phase 44 (ADR-0046): this build's identity, computed once here and inlined into the app through
// `env` below (read back by src/config/build-info.ts). See docs/operations/versioning.md.
const packageVersion = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version;
export const buildInfo = resolveBuildInfo({
  env: process.env,
  version: packageVersion,
  readGitSha: () => {
    try {
      return execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    } catch {
      return undefined; // no git (e.g. a `git archive` export) — the deploy script passes APP_COMMIT_SHA
    }
  },
});

const nextConfig = {
  env: {
    BASA3D_BUILD_VERSION: buildInfo.version,
    BASA3D_BUILD_CHANNEL: buildInfo.channel,
    BASA3D_BUILD_COMMIT: buildInfo.commit,
    BASA3D_BUILD_TIME: buildInfo.builtAt,
    // ADR-0054: 'vercel' | 'netlify' | 'other' — selects the trusted client-IP header (rate-limit.ts).
    BASA3D_DEPLOY_PLATFORM: resolveDeployPlatform(process.env),
  },
  async headers() {
    return [{ source: '/(.*)', headers: securityHeaders }];
  },
  // Phase 50: one-hop 308s for the `/handbook` aliases of `/cam-nang` (see the module for why).
  async redirects() {
    return handbookRedirects(process.env.NEXT_PUBLIC_LANGUAGE_SWITCHER_ENABLED === 'true');
  },
  // `npm test` builds and runs a production server (tests/helpers/test-runner.ts) in the same repo
  // a developer may have `npm run dev` running in. `next dev` and `next build`/`next start` write
  // incompatible webpack module-ID layouts into whatever distDir they're pointed at — sharing the
  // default `.next` between them corrupts whichever one runs second (manifests as "Cannot find
  // module './NNNN.js'" or "Cannot read properties of undefined (reading '/_app')" the next time
  // `next dev` starts). NEXT_DIST_DIR isolates the test build into `.next-test` so the two never
  // touch the same directory.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  // Keep lightweight marketing shortlists & clip manifest in Vercel serverless bundles,
  // while explicitly excluding heavy local video workspaces (~385 MB).
  outputFileTracingIncludes: {
    '/basaadmin/trend-hunter': ['./docs/marketing/**'],
    '/api/admin/trend-hunter/clips': ['./docs/marketing/**'],
  },
  outputFileTracingExcludes: {
    '*': ['./projects/video/**', './media/**'],
  },
  images: {
    remotePatterns: [
      ...(supabaseHostname
        ? [{ protocol: 'https', hostname: supabaseHostname, pathname: '/storage/v1/object/public/**' }]
        : []),
      { protocol: 'https', hostname: '*.supabase.co', pathname: '/storage/v1/object/public/**' },
      // Static VietQR transfer QR on the order-confirmation page (Phase 5, ADR-0014).
      { protocol: 'https', hostname: 'img.vietqr.io', pathname: '/image/**' },
    ],
  },
  webpack: (config, { isServer, webpack }) => {
    if (!isServer) {
      config.plugins.push(
        new webpack.NormalModuleReplacementPlugin(/^node:/, (resource) => {
          resource.request = resource.request.replace(/^node:/, '');
        })
      );
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
        module: false,
      };
    }
    return config;
  },
};

export default withNextIntl(nextConfig);



