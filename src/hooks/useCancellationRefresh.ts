import { useEffect, useRef } from 'react';

/** Refresh on returning to the page; poll only while a cancellation is pending. */
export function useCancellationRefresh(hasPending: boolean, refresh: () => void | Promise<void>) {
  const callback = useRef(refresh);
  useEffect(() => { callback.current = refresh; }, [refresh]);
  useEffect(() => {
    const update = () => { if (!document.hidden) void callback.current(); };
    window.addEventListener('focus', update);
    const timer = hasPending ? window.setInterval(update, 30_000) : undefined;
    return () => {
      window.removeEventListener('focus', update);
      if (timer !== undefined) window.clearInterval(timer);
    };
  }, [hasPending]);
}
