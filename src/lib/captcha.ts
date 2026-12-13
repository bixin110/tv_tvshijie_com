import crypto from 'node:crypto';
import { getPassword } from './auth';

const ttl = 180;
function signature(id: string, code: string) {
  return crypto.createHmac('sha256', getPassword()).update('captcha:' + id + ':' + code).digest('hex');
}

export function validCaptcha(cookie?: string, code?: string) {
  if (!cookie || typeof code !== 'string' || !/^\d{4}$/.test(code)) return false;
  const [expires, nonce, mac] = cookie.split('.');
  if (!/^\d{13}$/.test(expires) || Number(expires) <= Date.now() || !/^[a-f0-9]{32}$/.test(nonce) || !/^[a-f0-9]{64}$/.test(mac)) return false;
  return crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(signature(expires + '.' + nonce, code)));
}

const glyphs = [
  'M8 1C-1 1 -1 25 8 25S17 1 8 1Z','M3 6L9 1V25M3 25H15',
  'M1 7Q2 1 8 1C24 1 8 18 1 25H16','M1 2H15L6 12C20 9 18 31 1 23',
  'M12 25V1L1 17H16','M15 1H3L2 12C20 5 20 31 1 23',
  'M14 2C0 -3 -5 27 9 25C20 24 16 6 2 14','M1 1H16L5 25',
  'M8 13C-2 11 0 1 8 1S18 11 8 13C-3 15 0 25 8 25S19 15 8 13',
  'M2 24C16 29 21 -1 7 1C-4 2 0 20 14 12',
];
export function challenge() {
  const id = (Date.now() + ttl * 1000) + '.' + crypto.randomBytes(16).toString('hex');
  const code = String(crypto.randomInt(10000)).padStart(4, '0');
  const shapes = [...code].map((d,i) =>
    `<path transform="translate(${12+i*27} ${crypto.randomInt(7,13)}) rotate(${crypto.randomInt(-13,14)} 8 13)" d="${glyphs[Number(d)]}"/>`
  ).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="122" height="46" viewBox="0 0 122 46">
    <rect width="122" height="46" fill="#e8f4ff"/>
    <g fill="none" stroke="#21406a" stroke-linecap="round" stroke-linejoin="round" stroke-width="3.2">${shapes}</g>
    <path d="M0 13Q53 43 122 12M0 36Q74 1 122 30" fill="none" stroke="#458abe" opacity=".5"/>
  </svg>`;
  return { svg, cookie: id + '.' + signature(id, code), ttl };
}
