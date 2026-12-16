import { useEffect, useState } from 'react';
import { Instagram } from 'lucide-react';
import { trackEvent } from '@/lib/analytics';
import {
  getPublicSetting, parseInstagramPosts,
  INSTAGRAM_POSTS_KEY, INSTAGRAM_PROFILE_URL, INSTAGRAM_HANDLE,
} from '@/lib/siteSettings';

/** Home section: the Instagram posts an Admin chose, plus a follow link. */
export default function InstagramFeed() {
  const [posts, setPosts] = useState<string[]>([]);

  useEffect(() => {
    let alive = true;
    getPublicSetting(INSTAGRAM_POSTS_KEY).then((raw) => { if (alive) setPosts(parseInstagramPosts(raw)); });
    return () => { alive = false; };
  }, []);

  return (
    <section className="px-6 py-12" aria-labelledby="instagram-feed-title">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <span className="text-primary text-[10px] font-black tracking-[0.25em] uppercase">On Instagram</span>
          <h2 id="instagram-feed-title" className="text-3xl font-black italic uppercase tracking-tighter">
            Follow <span className="text-primary">{INSTAGRAM_HANDLE}</span>
          </h2>
        </div>
        <a
          href={INSTAGRAM_PROFILE_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackEvent('social_click', { platform: 'instagram', placement: 'home_feed' })}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-primary text-primary-foreground text-xs font-black uppercase tracking-widest self-start sm:self-auto"
        >
          <Instagram size={16} /> Follow us
        </a>
      </div>

      {posts.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {posts.map((src) => (
            <div key={src} className="rounded-2xl overflow-hidden border border-foreground/10 bg-card">
              <iframe
                src={src}
                title="African Boy on Instagram"
                loading="lazy"
                scrolling="no"
                className="w-full h-[520px] border-0 bg-white"
              />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
