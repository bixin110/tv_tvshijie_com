'use client';

import { useEffect } from 'react';

export function usePageTitle(title: string) {
  useEffect(() => {
    const sync = () => {
      if (document.title !== title) document.title = title;
    };
    sync();
    // Next.js can apply streamed metadata after the page has mounted.
    const observer = new MutationObserver(sync);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [title]);
}
