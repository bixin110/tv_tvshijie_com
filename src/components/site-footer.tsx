'use client';

import { useAuth } from '@/components/auth';

export function SiteFooter() {
  const { version } = useAuth();
  return (
    <footer className="border-t border-line py-4">
      <p className="site-width text-center text-xs text-faint lg:flex lg:items-center">
        <span className="hidden lg:block mr-auto font-semibold text-muted">良家影视</span>
        <a
          href="https://github.com/bixin110/tv_tvshijie_com/tree/main"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-accent"
        >
          LibreTV{version ? ` v${version}` : ''}
        </a>
        {' · '}
        AGPL-3.0 License
      </p>
    </footer>
  );
}
