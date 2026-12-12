import { useEffect, useState } from 'react';
import { feedPath, parseFeed, readFeed } from '@/lib/conference-feed';

export function useConferenceFeed() {
  const [feed, setFeed] = useState<ReturnType<typeof parseFeed>>();
  const [warning, setWarning] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      let latest = '';
      function apply(data: ReturnType<typeof parseFeed>) {
        if (controller.signal.aborted || data.attempted < latest) return false;
        latest = data.attempted; setFeed(data); return true;
      }
      const key = new URL('./data/conferences-v1.json', document.baseURI).href;
      const cache = await window.caches?.open('atlas-conference-feed-v1').catch(() => undefined);
      try {
        const cached = await cache?.match(key);
        if (cached) apply(parseFeed(await cached.json()));
      } catch { /* Continue with the packaged snapshot. */ }
      try {
        const {data,text} = await readFeed(key, controller.signal);
        if (apply(data)) await cache?.put(key,new Response(text)).catch(() => undefined);
      } catch { /* Try the public feed. */ }
      if (location.hostname === 'rishadamin001.github.io') {
        try {
          const {data,text} = await readFeed(feedPath, AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]));
          if (apply(data)) await cache?.put(key,new Response(text)).catch(() => undefined);
        } catch { if (!controller.signal.aborted) setWarning('Live refresh unavailable. Showing the last available catalogue.'); }
      }
    }
    void load();
    return () => controller.abort();
  }, []);
  return {feed, warning};
}
