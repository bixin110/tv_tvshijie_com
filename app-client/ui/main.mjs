import { deviceEntry } from './device.mjs';
import { normalizeSite, verifySite } from './site.mjs';

const form = document.querySelector('form');
const site = document.querySelector('#site');
const error = document.querySelector('#error');
const list = document.querySelector('#saved-sites');
const section = list.parentElement;
const key = 'tvshijie.bound-sites';
const english = !navigator.language.toLowerCase().startsWith('zh');
const t = (zh, en) => english ? en : zh;
if (english) {
  document.documentElement.lang = 'en';
  document.title = 'TVShiJie';
  document.querySelector('h1').textContent = 'TVShiJie';
  document.querySelector('main > p').textContent = 'Enter a TVShiJie site URL to verify it and load its sign-in form.';
  document.querySelector('label[for=site]').textContent = 'Site URL';
  site.placeholder = 'https://your-site.example';
  document.querySelector('#saved-title').textContent = 'Saved sites';
  form.querySelector('button[type=submit]').textContent = 'Verify and continue';
}
let saved = [];

try {
  const prior = JSON.parse(localStorage.getItem(key) ?? '[]');
  const legacy = localStorage.getItem('tvshijie.bound-site');
  if (Array.isArray(prior)) {
    saved = [...new Set([...prior, legacy].filter(value => {
      try { return typeof value === 'string' && normalizeSite(value) === value; }
      catch { return false; }
    }))].slice(0, 20);
  }
} catch { /* Keep the binding form usable if storage is unavailable. */ }

function remember(sites) {
  saved = sites;
  try {
    localStorage.setItem(key, JSON.stringify(saved));
    localStorage.removeItem('tvshijie.bound-site');
  } catch { /* The site can still be opened for this session. */ }
}

let verifying = false;

async function openSite(input) {
  if (verifying) return;
  const submit = form.querySelector('button[type=submit]');
  error.textContent = '';
  verifying = true;
  submit.disabled = true;
  submit.textContent = t('正在验证站点…', 'Verifying site…');
  try {
    const origin = normalizeSite(input);
    const challenge = await verifySite(origin);
    const entry = await deviceEntry(origin, challenge);
    remember([origin, ...saved.filter(value => value !== origin)].slice(0, 20));
    window.location.assign(entry);
  } catch (failure) {
    error.textContent = english ? 'Could not verify this site. Check the HTTPS address and device support.'
      : failure instanceof TypeError || failure.name === 'TimeoutError'
      ? '无法验证站点，请检查 HTTPS 网址和网络。'
      : failure instanceof SyntaxError ? '站点验证响应无效。' : failure.message;
  } finally {
    verifying = false;
    submit.disabled = false;
    submit.textContent = t('验证并继续', 'Verify and continue');
  }
}

function render() {
  section.hidden = saved.length === 0;
  list.replaceChildren();
  for (const origin of saved) {
    const row = document.createElement('li');
    const open = document.createElement('button');
    open.type = 'button';
    open.textContent = new URL(origin).host;
    open.addEventListener('click', () => openSite(origin));
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = t('移除', 'Remove');
    remove.setAttribute('aria-label', t('移除 ', 'Remove ') + new URL(origin).host);
    remove.addEventListener('click', () => {
      remember(saved.filter(value => value !== origin));
      if (site.value === origin) site.value = saved[0] ?? '';
      render();
    });
    row.append(open, remove);
    list.append(row);
  }
}

site.value = saved[0] ?? '';
render();
form.addEventListener('submit', event => {
  event.preventDefault();
  void openSite(site.value);
});
