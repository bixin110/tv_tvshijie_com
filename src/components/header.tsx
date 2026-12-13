'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useAuth } from './auth';
import { channels } from '@/lib/catalog';
import { useAppStore } from '@/lib/store';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ThemeToggle } from './theme';
import dynamic from 'next/dynamic';
import { requestShowDownloadManager } from './download-manager';
import { Icon, type IconName } from './icon';
import { SearchHistoryDropdown, useSearchHistory } from './search-history';
import { cn } from '@/lib/utils';

/** 顶部导航：Logo、搜索框（首页外）、历史、设置 */
const SourceManagerDrawer = dynamic(() => import('./source-manager').then(m => m.SourceManagerDrawer));
const HistoryPanel = dynamic(() => import('./history-panel').then(m => m.HistoryPanel));

export function Header() {
  const params = useSearchParams();
  const pathname = usePathname();
  return <Toolbar key={pathname + '?' + params.toString()} channel={params.get('channel')} searching={!!params.get('s')} />;
}

function Toolbar({ channel, searching }: { channel: string | null; searching: boolean }) {
  const { verified, logout } = useAuth();
  const enabled = useAppStore(s => s.doubanEnabled);
  const mode = useAppStore(s => s.recommendSource);
  const active = channel ?? (mode === 'douban' ? '电影' : null);
  const [showSearch, setShowSearch] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const sports = useSearchParams().get('sport') === '1' && pathname === '/live';
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(useSearchParams().get('history') === '1');
  const closeHistory = () => {
    setHistoryOpen(false);
    const url = new URL(window.location.href);
    if (url.searchParams.has('history')) {
      url.searchParams.delete('history');
      window.history.replaceState(window.history.state, '', url);
    }
  };
  /** 移动端（<sm）折叠菜单：窄屏放不下 5 个导航项 + 3 个图标按钮 */
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState('');
  // 与首页搜索框共用同一套「最近搜索」下拉逻辑
  const searchHistory = useSearchHistory(query);

  const closeMenu = () => setMenuOpen(false);

  const submitSearch = (text: string) => {
    const q = text.trim().slice(0, 100);
    if (!q) return;
    searchHistory.close();
    closeMenu();
    router.push(`/?s=${encodeURIComponent(q)}`, { scroll: false });
    // 顶栏搜索一并写入最近搜索（此前只有首页会记录）
    searchHistory.record(q);
  };

  const pickHistory = (text: string) => {
    setQuery(text);
    submitSearch(text);
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-surface/90 backdrop-blur border-b border-line">
        <div className="site-width min-h-14 lg:min-h-16 py-2 flex flex-wrap items-center gap-2 sm:gap-3">
          <Link href="/" aria-label="良家影视 首页" className="flex shrink-0 items-center gap-2 whitespace-nowrap lg:mr-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/liangjia.png" alt="" width={28} height={28} className="rounded-lg" />
            <span className="brand-gradient text-base font-bold sm:text-lg lg:text-xl">良家影视</span>
          </Link>
          <nav aria-label="一级分类" className="order-last flex w-full min-w-0 gap-1 overflow-x-auto whitespace-nowrap text-sm lg:order-none lg:w-auto lg:flex-1">
            {enabled && channels.filter(c => c !== '按片源').map(c => <Link key={c} prefetch={false} href={`/?channel=${encodeURIComponent(c)}`}
              aria-current={pathname === '/' && !searching && active === c ? 'page' : undefined}
              className="rounded-lg px-3 py-2 text-muted hover:bg-hover aria-[current=page]:bg-accent aria-[current=page]:text-on-accent">{c}</Link>)}
            <Link href="/live?sport=1" prefetch={false} aria-current={sports ? 'page' : undefined}
              className="rounded-lg px-3 py-2 text-muted hover:bg-hover aria-[current=page]:bg-accent aria-[current=page]:text-on-accent">体育</Link>
            {enabled && <Link href="/?channel=按片源" prefetch={false}
              aria-current={pathname === '/' && !searching && active === '按片源' ? 'page' : undefined}
              className="rounded-lg px-3 py-2 text-muted hover:bg-hover aria-[current=page]:bg-accent aria-[current=page]:text-on-accent">按片源</Link>}
          </nav>

          {showSearch && (
            <form
              className="order-[10000] w-full"
              onSubmit={(e) => {
                e.preventDefault();
                submitSearch(query);
              }}
            >
              <div ref={searchHistory.containerRef} className="relative">
                <input
                  className={cn(
                    'input w-full h-9',
                    // 展开时：上圆角与外框沿用聚焦样式，底边改为内部分隔线，与下拉拼成同一面板
                    searchHistory.visible &&
                      'rounded-b-none border-accent border-b-line bg-surface-raised focus-visible:ring-0'
                  )}
                  autoFocus aria-label="搜索影片"
                  placeholder="搜索影片..."
                  value={query}
                  maxLength={100}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    searchHistory.resetActive();
                  }}
                  onFocus={searchHistory.onFocus}
                  onKeyDown={(e) => searchHistory.onKeyDown(e, pickHistory)}
                  role="combobox"
                  aria-expanded={searchHistory.visible}
                  aria-controls="header-search-history"
                  aria-autocomplete="list"
                  aria-activedescendant={
                    searchHistory.visible && searchHistory.activeIndex >= 0
                      ? `header-search-history-${searchHistory.activeIndex}`
                      : undefined
                  }
                />
                {searchHistory.visible && (
                  <SearchHistoryDropdown
                    id="header-search-history"
                    matches={searchHistory.matches}
                    activeIndex={searchHistory.activeIndex}
                    onPick={pickHistory}
                    onRemove={searchHistory.remove}
                    onClearAll={searchHistory.clearAll}
                  />
                )}
              </div>
            </form>
          )}

          <div className="ml-auto flex items-center">
            <IconButton label="搜索影片" expanded={showSearch} onClick={() => { closeMenu(); setShowSearch(!showSearch); }}>
              <Icon name="search" />
            </IconButton>

          {/* 桌面 / 平板：完整导航 */}
          <nav className="hidden sm:flex items-center gap-1 ml-auto">
            <HeaderLink href="/live" active={pathname === '/live' && !sports}>
              直播
            </HeaderLink>
            <HeaderLink href="/about" active={pathname === '/about'}>
              关于
            </HeaderLink>
            <ThemeToggle />
            <IconButton label="观看历史" onClick={() => setHistoryOpen(true)}>
              <Icon name="clock" />
            </IconButton>
            <IconButton label="下载管理" onClick={requestShowDownloadManager}>
              <Icon name="download" />
            </IconButton>
            <IconButton label="设置" onClick={() => setSettingsOpen(true)}>
              <Icon name="gear" />
            </IconButton>
          </nav>

          <div className="sm:hidden flex items-center gap-1 shrink-0">
            <Link href="/live" prefetch={false} onClick={closeMenu}
              className="flex items-center gap-1 text-sm text-accent px-2 py-2 rounded-lg hover:bg-hover">
              <Icon name="bolt" className="w-4 h-4" />直播
            </Link>
            <IconButton
              label={menuOpen ? '关闭菜单' : '打开菜单'}
              expanded={menuOpen}
              onClick={() => { setShowSearch(false); setMenuOpen(v => !v); }}
            >
              <Icon name={menuOpen ? 'close' : 'menu'} />
            </IconButton>
          </div>
          {verified && <IconButton label="退出登录" onClick={() => { closeMenu(); void logout(); }}>
            <svg aria-hidden="true" className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5M9 12h12m-5-5 5 5-5 5" />
            </svg>
          </IconButton>}
          </div>
        </div>

        {/* 手机折叠菜单：链接 + 次要操作；点任一项后自动收起 */}
        {menuOpen && (
          <nav
            aria-label="主菜单"
            className="sm:hidden border-t border-line bg-surface/95 backdrop-blur px-3 py-2 pb-[calc(0.5rem_+_env(safe-area-inset-bottom))] animate-fade-in"
          >
            <div className="grid grid-cols-2 gap-1.5">
              <MenuAction icon="gear" onClick={() => { closeMenu(); setSettingsOpen(true); }}>
                设置
              </MenuAction>
              <MenuRow href="/about" active={pathname === '/about'} icon="alert" onNavigate={closeMenu}>
                关于
              </MenuRow>
              <MenuAction
                icon="clock"
                onClick={() => {
                  closeMenu();
                  setHistoryOpen(true);
                }}
              >
                观看历史
              </MenuAction>
              <MenuAction
                icon="download"
                onClick={() => {
                  closeMenu();
                  requestShowDownloadManager();
                }}
              >
                下载管理
              </MenuAction>
            </div>
            <div className="mt-1.5 flex items-center justify-between rounded-lg bg-chip px-3 py-2">
              <span className="text-xs text-muted">外观主题</span>
              <ThemeToggle />
            </div>
          </nav>
        )}
      </header>

      {settingsOpen && <SourceManagerDrawer open={settingsOpen} onClose={() => setSettingsOpen(false)} />}
      {historyOpen && <HistoryPanel open={historyOpen} onClose={closeHistory} />}
    </>
  );
}

function HeaderLink({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={cn(
        'px-2.5 py-1.5 rounded-md text-sm transition-colors',
        active ? 'text-content bg-hover' : 'text-muted hover:text-content'
      )}
    >
      {children}
    </Link>
  );
}

function IconButton({
  label,
  onClick,
  expanded,
  children,
}: {
  label: string;
  onClick: () => void;
  /** 展开态按钮（汉堡菜单）需要 aria-expanded 告知辅助技术 */
  expanded?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      className="p-2 rounded-md text-muted hover:text-content hover:bg-hover transition-colors"
      title={label}
      aria-label={label}
      aria-expanded={expanded}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

/** 手机折叠菜单里的导航项（整行可点，40px 高） */
function MenuRow({
  href,
  active,
  icon,
  onNavigate,
  children,
}: {
  href: string;
  active: boolean;
  icon: IconName;
  onNavigate: () => void;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      className={cn(
        'flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm transition-colors',
        active ? 'bg-hover text-content' : 'text-muted hover:bg-hover hover:text-content'
      )}
    >
      <Icon name={icon} className="w-4 h-4 shrink-0" />
      {children}
    </Link>
  );
}

/** 手机折叠菜单里的动作项（打开抽屉，不是跳转） */
function MenuAction({
  icon,
  onClick,
  children,
}: {
  icon: IconName;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-muted hover:bg-hover hover:text-content transition-colors text-left"
    >
      <Icon name={icon} className="w-4 h-4 shrink-0" />
      {children}
    </button>
  );
}
