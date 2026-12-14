export function normalizeSite(input) {
  const value = input.trim();
  if (!value) throw new Error('请输入站点网址。');
  const url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(value) ? value : 'https://' + value);
  if (url.protocol !== 'https:' || url.username || url.password) {
    throw new Error('请输入不含用户名或密码的 HTTPS 站点网址。');
  }
  return url.origin;
}
