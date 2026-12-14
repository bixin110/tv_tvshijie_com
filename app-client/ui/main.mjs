import { normalizeSite, verifySite } from './site.mjs';

const form = document.querySelector('form');
const site = document.querySelector('#site');
const error = document.querySelector('#error');
const list = document.querySelector('#saved-sites');
const section = list.parentElement;
const key = 'tvshijie.bound-sites';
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
  submit.textContent = '正在验证站点…';
  try {
    const origin = normalizeSite(input);
    await verifySite(origin);
    remember([origin, ...saved.filter(value => value !== origin)].slice(0, 20));
    const url = new URL(origin);
    url.searchParams.set('client', 'app');
    window.location.assign(url);
  } catch (failure) {
    error.textContent = failure instanceof TypeError || failure.name === 'TimeoutError'
      ? '无法验证站点，请检查 HTTPS 网址和网络。'
      : failure instanceof SyntaxError ? '站点验证响应无效。' : failure.message;
  } finally {
    verifying = false;
    submit.disabled = false;
    submit.textContent = '验证并继续';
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
    remove.textContent = '移除';
    remove.setAttribute('aria-label', '移除 ' + new URL(origin).host);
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
