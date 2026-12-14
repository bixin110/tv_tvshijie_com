'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api, onUnauthorized, STATUS_QUERY_KEY } from '@/lib/client-api';
import { applyEnvPresets } from '@/lib/subscription-sync';
import { useToast } from './toast';

/**
 * 认证上下文：
 * - 页面加载时查询 /api/status 判断会话有效性；
 * - 任何 API 返回 401/503 时全局打开登录框（客户端 API 层统一触发，不再散落检查）。
 */

type SetupRequired = boolean;

interface AuthContextValue {
  checked: boolean;
  verified: boolean;
  /** 服务器未设置 PASSWORD，需要管理员配置 */
  setupRequired: SetupRequired;
  /** /api/status 返回的应用版本（构建时从 package.json 注入） */
  version: string | null;
  openLogin: () => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  checked: false,
  verified: false,
  setupRequired: false,
  version: null,
  openLogin: () => {},
  logout: async () => {},
});

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [checked, setChecked] = useState(false);
  const [verified, setVerified] = useState(false);
  const [setupRequired, setSetupRequired] = useState(false);
  const [version, setVersion] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // 与 Providers 共用同一 query key 与缓存，避免 /api/status 被请求两次
  useEffect(() => {
    let cancelled = false;
    queryClient
      .fetchQuery({ queryKey: STATUS_QUERY_KEY, queryFn: () => api.status() })
      .then((s) => {
        if (cancelled) return;
        setVerified(s.verified && new URLSearchParams(location.search).get('appEnroll') !== '1');
        setSetupRequired(!s.passwordRequired);
        setVersion(s.version);
        setChecked(true);
      })
      .catch(() => {
        if (!cancelled) setChecked(true);
      });
    return () => {
      cancelled = true;
    };
  }, [queryClient]);

  useEffect(
    () =>
      onUnauthorized((event) => {
        const setup = (event as CustomEvent).detail === 'setup';
        setSetupRequired(setup);
        setVerified(false);
        setModalOpen(true);
      }),
    []
  );

  const openLogin = useCallback(() => setModalOpen(true), []);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      toast('退出失败，请检查网络后重试', 'warning');
      return;
    }
    queryClient.clear();
    setVerified(false);
    setModalOpen(true);
    toast('已退出登录', 'info');
  }, [toast, queryClient]);

  const handleLoginSuccess = useCallback(async () => {
    const url = new URL(location.href);
    if (url.searchParams.has('appEnroll')) {
      url.searchParams.delete('appEnroll');
      history.replaceState(null, '', url);
    }
    setVerified(true);
    setSetupRequired(false);
    setModalOpen(false);
    // 登录前以 401 失败的查询（如豆瓣推荐）需要重新拉取
    queryClient.invalidateQueries();
    toast('验证成功', 'success');
    // 登录前的状态不携带任何片源，必须使用新会话重新读取。
    try {
      await queryClient.cancelQueries({ queryKey: STATUS_QUERY_KEY });
      const status = await api.status();
      queryClient.setQueryData(STATUS_QUERY_KEY, status);
      if (status.verified) await applyEnvPresets(status, { verified: true });
    } catch {
      // 补拉预置数据失败不影响登录后的正常使用
    }
  }, [toast, queryClient]);

  return (
    <AuthContext.Provider value={{ checked, verified, setupRequired, version, openLogin, logout }}>
      {!checked ? <div className="min-h-dvh bg-[#090f1d]" role="status" aria-label="正在验证登录状态" /> :
        verified && !modalOpen ? children : <LoginScreen setupRequired={setupRequired} onSuccess={handleLoginSuccess} />}
    </AuthContext.Provider>
  );
}

function LoginScreen({ setupRequired, onSuccess }: { setupRequired: boolean; onSuccess: () => void }) {
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [visible, setVisible] = useState(false);
  const [image, setImage] = useState(0);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [appSite, setAppSite] = useState('');
  const [appEnglish, setAppEnglish] = useState(false);
  const t = (zh: string, en: string) => appEnglish ? en : zh;
  const [canSavePassword, setCanSavePassword] = useState(false);
  const [rememberPassword, setRememberPassword] = useState(false);
  useEffect(() => {
    if (new URLSearchParams(location.search).get('client') === 'app') {
      setAppSite(location.origin);
      setAppEnglish(!navigator.language.toLowerCase().startsWith('zh'));
    }
    setCanSavePassword(window.isSecureContext && 'PasswordCredential' in window &&
      typeof navigator.credentials?.store === 'function');
  }, []);

  function refresh() {
    setReady(false);
    setCode('');
    setImage(i => i + 1);
  }

  async function submit() {
    if (!ready || busy || !password || code.length !== 4) return;
    setBusy(true);
    setError('');
    try {
      await api.login(password, code, Boolean(appSite));
      if (rememberPassword && canSavePassword) {
        try {
          const PasswordCredential = (window as unknown as {
            PasswordCredential: new (data: Record<'id' | 'password', string>) => Credential;
          }).PasswordCredential;
          void navigator.credentials.store(new PasswordCredential({ id: location.hostname, password }))
            .catch(() => {});
        } catch { /* Login remains valid when the platform declines password saving. */ }
      }
      onSuccess();
    } catch (e) {
      const message = e instanceof Error ? e.message : '登录失败，请重试';
      setError(message === '需要登录' ? '密码错误，请重试' : message);
      refresh();
    } finally {
      setBusy(false);
    }
  }

  const field = 'h-12 w-full min-w-0 rounded-xl border border-white/15 bg-black/20 px-4 text-base text-white outline-none placeholder:text-slate-500 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/15';
  return (
    <main className="min-h-dvh flex flex-col items-center justify-center px-4 py-8 text-slate-100"
      style={{background:'radial-gradient(ellipse at 18% 10%, #113656, transparent 53%), radial-gradient(ellipse at 92% 98%, #362039, transparent 48%), #090f1d'}}>
      <section aria-labelledby="login-title" className="w-full max-w-[420px] rounded-3xl border border-white/10 bg-[#111c2e]/95 p-6 sm:p-9 shadow-2xl">
        <div className="flex items-center gap-3 mb-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/liangjia.png" width="40" height="40" alt="" className="rounded-xl" />
          <span className="text-xl font-bold tracking-wider">{t('良家影视', 'TVShiJie')}</span>
        </div>
        <h1 id="login-title" className="text-2xl font-semibold">{setupRequired ? t('需要配置密码', 'Password setup required') : t('欢迎回来', 'Welcome back')}</h1>
        {appSite && <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-300">
          <label className="min-w-0 flex-1">{t('站点网址', 'Site URL')}<input className={field + ' mt-1'} readOnly value={appSite} /></label>
          <button type="button" className="text-cyan-300" onClick={() => history.back()}>{t('切换站点', 'Switch site')}</button>
        </div>}
        {setupRequired ? <p className="mt-3 text-slate-300">请联系管理员配置 PASSWORD 环境变量。</p> :
          <form className="mt-6 space-y-5" onSubmit={e => { e.preventDefault(); void submit(); }}>
            <label className="block text-sm">{t('访问密码', 'Access password')}
              <span className="relative block mt-2">
                <input required autoComplete="current-password" type={visible ? 'text' : 'password'} value={password}
                  placeholder={t('请输入访问密码', 'Enter your access password')} className={field + ' pr-16'} onChange={e => setPassword(e.target.value)} />
                <button type="button" className="absolute inset-y-0 right-0 px-4 text-cyan-300" onClick={() => setVisible(v => !v)}>{visible ? t('隐藏', 'Hide') : t('显示', 'Show')}</button>
              </span>
            </label>
            <div>
              <div className="flex justify-between text-sm mb-2">
                <label htmlFor="captcha">{t('验证码', 'Verification code')}</label>
                <button type="button" className="text-cyan-300" disabled={busy} onClick={() => { setError(''); refresh(); }}>{t('换一张', 'Refresh')}</button>
              </div>
              <div className="flex gap-3">
                <input id="captcha" required autoComplete="off" inputMode="numeric" maxLength={4} value={code}
                  onChange={e => setCode(e.target.value.replace(/\D/g,''))} className={field} placeholder={t('4 位数字', '4 digits')} />
                <button type="button" aria-label="刷新验证码" className="rounded-xl overflow-hidden shrink-0 bg-sky-100" disabled={busy} onClick={refresh}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img key={image} width="122" height="46" src={'/api/captcha?v=' + image} alt="数字验证码"
                    onLoad={() => setReady(true)} onError={() => setError('验证码加载失败，请点击换一张')} />
                </button>
              </div>
            </div>
            {canSavePassword && <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={rememberPassword} onChange={e => setRememberPassword(e.target.checked)} />
              {t('保存密码到密码管理器', 'Save to password manager')}
            </label>}
            {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
            <button disabled={!ready || !password || code.length !== 4 || busy} className="h-12 w-full rounded-xl bg-cyan-400 font-semibold text-slate-950 hover:bg-cyan-300 disabled:opacity-60">
              {busy ? t('正在验证…', 'Verifying…') : t('登录', 'Sign in')}
            </button>
          </form>}
      </section>
    </main>
  );
}
