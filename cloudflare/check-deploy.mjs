import { readFileSync } from 'node:fs';

const config = JSON.parse(readFileSync('wrangler.jsonc', 'utf8'));
const service = config.services.find(s => s.binding === 'WORKER_SELF_REFERENCE')?.service;
console.log('Deploy revision', process.env.WORKERS_CI_COMMIT_SHA || 'local', 'worker', config.name, 'self', service);
if (config.name !== 'tv-clean' || service !== config.name) {
  throw new Error('Worker name or self binding mismatch. Check the deployment branch and revision.');
}
