import ipaddr from 'ipaddr.js';
import { resolve4, resolve6 } from 'node:dns/promises';

// Workers uses public fetch, not Node's connection dispatcher. No private IPTV.
export const allowLivePrivate = () => false;
export const runWithSSRFProtection = async (_options, fn) => fn();

export function isPrivateIP(value) {
  try {
    const ip = ipaddr.process(value.replace(/^\[|\]$/g, ''));
    if (ip.range() !== 'unicast') return true;
    // Allow only allocated global-unicast space for IPv6.
    return ip.kind() === 'ipv6' && (ip.toByteArray()[0] & 0xe0) !== 0x20;
  } catch {
    return true;
  }
}

export function isValidProxyUrl(value) {
  try {
    const url = new URL(value);
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return false;
    const host = url.hostname.replace(/\.$/, '');
    if (ipaddr.isValid(host) || host.startsWith('[')) return !isPrivateIP(host);
    return host.includes('.') && !/\.(localhost|local|internal|home|invalid)$/i.test(host);
  } catch {
    return false;
  }
}

async function answers(resolve, host) {
  try {
    const records = await resolve(host);
    if (!Array.isArray(records)) throw Error('Malformed DNS response');
    return records;
  } catch (error) {
    if (error.code === 'ENODATA') return [];
    if (resolve !== resolve4 && resolve !== resolve6) throw error;
    // Some workerd versions reject native DNS queries. Validate both families
    // through the same provider without sending the URL, headers or credentials.
    const type = resolve === resolve4 ? 'A' : 'AAAA';
    const endpoint = new URL('https://cloudflare-dns.com/dns-query');
    endpoint.searchParams.set('name', host);
    endpoint.searchParams.set('type', type);
    const res = await fetch(endpoint.href, {
      headers: { Accept: 'application/dns-json' },
      signal: AbortSignal.timeout(3000),
      redirect: 'manual',
    });
    if (!res.ok) throw Object.assign(Error(), { code: 'DOH_HTTP_' + res.status });
    const data = await res.json();
    if (data.Status !== 0 || data.TC) throw Object.assign(Error(), { code: 'DOH_RESPONSE_' + data.Status });
    return (data.Answer ?? []).filter(r => r.type === 1 || r.type === 28).map(r => r.data);
  }
}

async function inspectDNS(value, resolvers = [resolve4, resolve6]) {
  try {
    const host = new URL(value).hostname.replace(/\.$/, '');
    if (ipaddr.isValid(host) || host.startsWith('[')) return isPrivateIP(host);
    let timer;
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('DNS timeout')), 4000);
    });
    const records = Promise.all(resolvers.map(resolve => answers(resolve, host)));
    const ips = (await Promise.race([records, timeout]).finally(() => clearTimeout(timer))).flat();
    if (!ips.length) return 'NO_ADDRESS';
    return ips.some(isPrivateIP) ? 'RESERVED' : false;
  } catch (err) {
    return 'DNS_' + (err?.code || err?.name || 'ERROR');
  }
}

export async function isBlockedByDNS(value, resolvers) {
  return Boolean(await inspectDNS(value, resolvers));
}

export async function checkUpstreamAllowed(value) {
  const reason = isValidProxyUrl(value) ? await inspectDNS(value) : 'INVALID_URL';
  if (reason) {
    return { ok: false, reason: '仅允许可解析的公网 HTTP/HTTPS 地址 (WORKER_PUBLIC_DNS_ONLY) ' + reason };
  }
  return { ok: true };
}
export const checkLiveUrlAllowed = checkUpstreamAllowed;
