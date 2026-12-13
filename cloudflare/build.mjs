import { spawnSync } from 'node:child_process';
import { renameSync, writeFileSync, existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

process.env.LIBRETV_WORKER_BUILD = '1';
process.env.DOCKER_BUILD = '1';
const result = spawnSync('opennextjs-cloudflare build', { shell: true, stdio: 'inherit' });
if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status ?? 1);

const root = '.next/server';
if (!existsSync('.open-next/worker.js')) throw Error('Missing OpenNext worker');
const files = readdirSync(root, { recursive: true }).filter(f => f.endsWith('.js'));
if (!files.some(f => readFileSync(join(root, f), 'utf8').includes('WORKER_PUBLIC_DNS_ONLY'))) {
  throw Error('Worker network adapter missing from Next server bundle');
}

// Only deployed custom domains redirect. Local preview and self bindings keep their protocols.
const config = JSON.parse(readFileSync('wrangler.jsonc', 'utf8'));
const hosts = (config.routes ?? []).filter(r => r.custom_domain).map(r => r.pattern);
if (hosts.length) {
  const entry = '.open-next/worker.js';
  renameSync(entry, '.open-next/application.js');
  writeFileSync(entry, [
    "import app from './application.js';",
    "export * from './application.js';",
    'const hosts = new Set(' + JSON.stringify(hosts) + ');',
    'export default { ...app, fetch(request, env, ctx) {',
    '  const url = new URL(request.url);',
    "  if (url.protocol === 'http:' && hosts.has(url.hostname)) {",
    "    url.protocol = 'https:';",
    "    return Response.redirect(url.href, 308);",
    '  }',
    '  return app.fetch(request, env, ctx);',
    '} };',
  ].join('\n'));
}
