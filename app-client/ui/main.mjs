import { deviceProof } from './device.mjs';
import { normalizeSite, verifySite } from './site.mjs';

const $ = selector => document.querySelector(selector);
const form = $('form');
const site = $('#site');
const fields = $('#credentials');
const passwordInput = $('#password');
const code = $('#code');
const image = $('#image');
const status = $('#status');
const error = $('#error');
const login = $('#login');
const list = $('#saved-sites');
const storageKey = 'tvshijie.bound-sites';
const english = !navigator.language.toLowerCase().startsWith('zh');
const t = (zh, en) => english ? en : zh;
if (english) {
  document.documentElement.lang = 'en';
  document.title = $('h1').textContent = 'TVShiJie';
  $('main > p').textContent = 'Enter a URL or choose a saved site.';
  $('label[for=site]').textContent = 'Site URL';
  $('label[for=password]').textContent = 'Access password';
  $('label[for=code]').textContent = 'Four-digit verification code';
  site.placeholder = 'https://your-site.example';
  $('#saved-title').textContent = 'Saved sites';
  $('#refresh').setAttribute('aria-label', 'Refresh verification code');
  image.alt = 'Verification code';
  login.textContent = 'Sign in';
}

let saved = [];
let revision = 0;
let timer;
let active;
let imageUrl;

try {
  const prior = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
  const legacy = localStorage.getItem('tvshijie.bound-site');
  if (Array.isArray(prior)) saved = [...new Set([...prior, legacy].filter(value => {
    try { return typeof value === 'string' && normalizeSite(value) === value; }
    catch { return false; }
  }))].slice(0, 20);
} catch { /* Site selection remains available without storage. */ }

function remember(sites) {
  saved = sites;
  try {
    localStorage.setItem(storageKey, JSON.stringify(saved));
    localStorage.removeItem('tvshijie.bound-site');
  } catch { /* Keep the current list in memory. */ }
  render();
}

async function request(origin, body) {
  const res = await fetch(new URL('/api/app-login', origin), {
    method: 'POST',
    credentials: 'omit',
    redirect: 'error',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}

function clearImage() {
  image.removeAttribute('src');
  if (imageUrl) URL.revokeObjectURL(imageUrl);
  imageUrl = undefined;
}

function checkSite(keepCredentials = false, message = '') {
  clearTimeout(timer);
  const current = ++revision;
  active = undefined;
  fields.hidden = true;
  login.disabled = true;
  clearImage();
  code.value = '';
  if (!keepCredentials) passwordInput.value = '';
  error.textContent = message;
  status.textContent = '';
  if (!site.value.trim()) return;
  status.textContent = t('正在检查站点…', 'Checking site…');
  timer = setTimeout(async () => {
    try {
      const origin = normalizeSite(site.value);
      const challenge = await verifySite(origin);
      if (current !== revision) return;
      const proof = await deviceProof(origin, challenge);
      const result = await request(origin, { action: 'captcha', challenge, ...proof });
      if (current !== revision) return;
      if (![result.svg, result.captcha, result.ticket].every(value => typeof value === 'string')) {
        throw new Error('Invalid captcha response');
      }
      imageUrl = URL.createObjectURL(new Blob([result.svg], { type: 'image/svg+xml' }));
      image.src = imageUrl;
      active = { origin, challenge, captcha: result.captcha, ticket: result.ticket };
      fields.hidden = false;
      login.disabled = false;
      if (keepCredentials) code.focus();
    } catch {
      if (current === revision) error.textContent = t('站点不可用或尚未支持此版本的 App 登录。', 'Site unavailable or this version of App sign-in is unsupported.');
    } finally {
      if (current === revision) status.textContent = '';
    }
  }, keepCredentials ? 0 : 450);
}

function render() {
  list.parentElement.hidden = saved.length === 0;
  list.replaceChildren();
  for (const origin of saved) {
    const row = document.createElement('li');
    const choose = document.createElement('button');
    choose.type = 'button';
    choose.textContent = new URL(origin).host;
    choose.addEventListener('click', () => {
      site.value = origin;
      checkSite();
    });
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = t('移除', 'Remove');
    remove.setAttribute('aria-label', t('移除 ', 'Remove ') + choose.textContent);
    remove.addEventListener('click', () => remember(saved.filter(value => value !== origin)));
    row.append(choose, remove);
    list.append(row);
  }
}

const hex = bytes => Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (!active || login.disabled) return;
  const selected = active;
  login.disabled = true;
  error.textContent = '';
  status.textContent = t('正在登录…', 'Signing in…');
  const { value: password } = passwordInput;
  const input = { password, code: code.value };
  try {
    const verifier = hex(crypto.getRandomValues(new Uint8Array(32)));
    const commitment = hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
    const proof = await deviceProof(selected.origin, selected.ticket + ':' + commitment);
    if (selected !== active) return;
    const { origin, ...challenge } = selected;
    const { handoff, fingerprint } = await request(origin, { action: 'login', ...challenge, ...proof, ...input, commitment });
    if (selected !== active) return;
    if (typeof handoff !== 'string' || typeof fingerprint !== 'string') throw new Error('invalid');
    remember([origin, ...saved.filter(value => value !== origin)].slice(0, 20));
    passwordInput.value = '';
    const entry = document.createElement('form');
    entry.method = 'POST';
    entry.action = new URL('/api/app-entry', origin).href;
    entry.hidden = true;
    for (const [name, value] of Object.entries({ handoff, fingerprint, verifier })) {
      const field = document.createElement('input');
      field.type = 'hidden';
      field.name = name;
      field.value = value;
      entry.append(field);
    }
    document.body.append(entry);
    entry.submit();
  } catch (failure) {
    if (selected !== active) return;
    const message = {
      password: t('密码错误，请重试。', 'Incorrect password. Try again.'),
      captcha: t('验证码错误或已过期。', 'Incorrect or expired verification code.'),
      limited: t('尝试次数过多，请稍后重试。', 'Too many attempts. Try again later.'),
    }[failure.message] ?? t('登录失败，请重试。', 'Sign-in failed. Try again.');
    checkSite(true, message);
  }
});

site.addEventListener('input', () => checkSite());
$('#refresh').addEventListener('click', () => checkSite(true));
site.value = saved[0] ?? '';
render();
checkSite();
