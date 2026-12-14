import { normalizeSite } from './site.mjs';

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

function openSite(input) {
  const origin = normalizeSite(input);
  remember([origin, ...saved.filter(value => value !== origin)].slice(0, 20));
  const url = new URL(origin);
  url.searchParams.set('client', 'app');
  window.location.assign(url);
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
  try { openSite(site.value); }
  catch (failure) {
    error.textContent = failure instanceof TypeError ? '站点网址格式无效。' : failure.message;
  }
});
