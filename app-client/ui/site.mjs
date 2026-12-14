export function normalizeSite(input) {
  const value = input.trim();
  if (!value) throw new Error('请输入站点网址。');
  const url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(value) ? value : 'https://' + value);
  if (url.protocol !== 'https:' || url.username || url.password) {
    throw new Error('请输入不含用户名或密码的 HTTPS 站点网址。');
  }
  return url.origin;
}

export async function verifySite(origin, request = fetch) {
  const response = await request(new URL('/api/app-compat', origin), {
    credentials: 'omit',
    redirect: 'error',
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok || !response.headers.get('content-type')?.startsWith('application/json')) {
    throw new Error('这个网址不是兼容的良家影视站点。');
  }
  const data = await response.json();
  if (data?.application !== 'tvshijie' || data.protocolVersion !== 1) {
    throw new Error('这个网址不是兼容的良家影视站点。');
  }
  if (data.loginConfigured !== true) throw new Error('该站点尚未配置访问密码。');
  if (typeof data.challenge !== 'string' || data.challenge.length > 256) {
    throw new Error('该站点尚未启用 App 设备验证。');
  }
  return data.challenge;
}
