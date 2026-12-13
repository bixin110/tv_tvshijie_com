import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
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
