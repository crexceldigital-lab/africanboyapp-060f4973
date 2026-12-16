import { useEffect, useState } from 'react';
import { Copy, Instagram, Loader2, MessageCircle, ShoppingBag, Target } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import {
  META_PIXEL_KEY, INSTAGRAM_POSTS_KEY, MAX_INSTAGRAM_POSTS, INSTAGRAM_HANDLE,
  instagramEmbedUrl, normalizePixelId, resetPublicSettingCache,
} from '@/lib/siteSettings';
import { useSupportWhatsApp, formatSupportNumber } from '@/lib/supportContact';

const FEED_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/meta-product-feed`;
const SITE = 'https://africanboy.africa';

const card = 'bg-card border border-foreground/5 rounded-2xl p-5 space-y-4';
const label = 'text-[10px] font-black uppercase tracking-widest text-muted-foreground';
const input = 'w-full bg-background border border-foreground/10 rounded-xl px-4 py-2.5 text-sm';
const saveBtn = 'px-5 py-2.5 bg-primary text-primary-foreground rounded-xl text-xs font-black tracking-widest disabled:opacity-50';

async function copy(text: string, what: string) {
  try { await navigator.clipboard.writeText(text); toast.success(`${what} copied`); }
  catch { toast.error('Could not copy. Select the text and copy it yourself.'); }
}

async function saveSetting(key: string, value: string) {
  const { error } = await (supabase as any).from('app_settings')
    .upsert({ key, value, is_public: true, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message);
  // Only report success once the saved value reads back from the database.
  const { data, error: readError } = await (supabase as any).from('app_settings').select('value').eq('key', key).maybeSingle();
  if (readError || (data?.value ?? '') !== value) throw new Error(readError?.message || 'The change was not saved.');
  resetPublicSettingCache(key);
}

export default function MetaInstagramManager() {
  const supportWa = useSupportWhatsApp();
  const [loading, setLoading] = useState(true);
  const [pixel, setPixel] = useState('');
  const [posts, setPosts] = useState('');
  const [saving, setSaving] = useState<'pixel' | 'posts' | null>(null);

  useEffect(() => {
    (async () => {
      const { data, error } = await (supabase as any).from('app_settings')
        .select('key,value').in('key', [META_PIXEL_KEY, INSTAGRAM_POSTS_KEY]);
      if (error) toast.error(error.message);
      for (const row of data || []) {
        if (row.key === META_PIXEL_KEY) setPixel(row.value || '');
        if (row.key === INSTAGRAM_POSTS_KEY) {
          try { setPosts((JSON.parse(row.value || '[]') as string[]).join('\n')); } catch { setPosts(''); }
        }
      }
      setLoading(false);
    })();
  }, []);

  const savePixel = async () => {
    const trimmed = pixel.trim();
    if (trimmed && !normalizePixelId(trimmed)) { toast.error('A Pixel ID is a number of 8 to 20 digits, with no spaces.'); return; }
    setSaving('pixel');
    try { await saveSetting(META_PIXEL_KEY, trimmed); toast.success(trimmed ? 'Pixel ID saved' : 'Pixel turned off'); }
    catch (e: any) { toast.error(e.message); }
    setSaving(null);
  };

  const savePosts = async () => {
    const lines = posts.split('\n').map(l => l.trim()).filter(Boolean);
    const bad = lines.find(l => !instagramEmbedUrl(l));
    if (bad) { toast.error(`This is not an Instagram post or reel link: ${bad}`); return; }
    if (lines.length > MAX_INSTAGRAM_POSTS) { toast.error(`Add at most ${MAX_INSTAGRAM_POSTS} posts.`); return; }
    setSaving('posts');
    try { await saveSetting(INSTAGRAM_POSTS_KEY, JSON.stringify(lines)); toast.success('Instagram posts saved'); }
    catch (e: any) { toast.error(e.message); }
    setSaving(null);
  };

  const waLine = supportWa ? `\nWhatsApp: https://wa.me/${supportWa} (${formatSupportNumber(supportWa)})` : '';
  const replies = [
    {
      title: 'Instant reply (first message)',
      text: `Hi, thanks for messaging African Boy! 🖤💛\nShop the collection: ${SITE}/shop\nTrack an order: ${SITE}/track-order${waLine}\nA team member will reply shortly.`,
    },
    { title: 'FAQ: How do I order?', text: `Order online at ${SITE}/shop. Choose your size, add to cart and pay with mobile money. Delivery is available across Tanzania.` },
    { title: 'FAQ: Where is my order?', text: `Track your order here with your order number and phone number: ${SITE}/track-order` },
    { title: 'FAQ: Do you ship outside Tanzania?', text: `Yes. Add items to your cart at ${SITE}/shop and choose "Request International Shipping". We confirm the shipping cost before you pay.` },
    { title: 'Away message', text: `Thanks for your message! We're away right now and will reply as soon as we're back. You can still shop any time at ${SITE}/shop` },
  ];

  if (loading) return <div className="flex justify-center py-10"><Loader2 className="animate-spin text-primary" /></div>;

  return (
    <div className="space-y-6">
      <div className={card}>
        <h2 className="text-sm font-black uppercase tracking-widest flex items-center gap-2"><ShoppingBag size={16} className="text-primary" /> Instagram Shopping catalog</h2>
        <p className="text-xs text-muted-foreground">This link lists every active product with its photo, price in TZS and Tanzania stock. Meta reads it on a schedule, so product changes reach Instagram without extra work.</p>
        <div className="flex flex-col sm:flex-row gap-3">
          <input readOnly value={FEED_URL} aria-label="Catalog feed link" className={input} onFocus={e => e.currentTarget.select()} />
          <button onClick={() => copy(FEED_URL, 'Catalog link')} className={`${saveBtn} flex items-center justify-center gap-2`}><Copy size={14} /> COPY</button>
        </div>
        <ol className="text-xs text-muted-foreground list-decimal pl-5 space-y-1">
          <li>Open Meta Commerce Manager and create a catalog for ecommerce (or open your existing one).</li>
          <li>Choose Data sources, then Data feed, then Scheduled feed, and paste the link above. Set it to update daily and the currency to TZS.</li>
          <li>Connect the catalog to {INSTAGRAM_HANDLE}. Product tagging on Instagram also needs Meta to approve the account for shopping in your country.</li>
        </ol>
      </div>

      <div className={card}>
        <h2 className="text-sm font-black uppercase tracking-widest flex items-center gap-2"><Target size={16} className="text-primary" /> Meta Pixel (Instagram and Facebook ads)</h2>
        <p className="text-xs text-muted-foreground">Paste the Pixel ID from Meta Events Manager. The site then reports page visits, product views, add to cart, checkout started and paid orders. Leave it empty to keep the Pixel off. Visitors in Europe, the UK and Canada are not tracked.</p>
        <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
          <div className="flex-1">
            <label htmlFor="meta-pixel-id" className={label}>Meta Pixel ID</label>
            <input id="meta-pixel-id" inputMode="numeric" value={pixel} onChange={e => setPixel(e.target.value)} placeholder="e.g. 123456789012345" className={`mt-1 ${input}`} />
          </div>
          <button onClick={savePixel} disabled={saving === 'pixel'} className={saveBtn}>{saving === 'pixel' ? 'SAVING…' : 'SAVE'}</button>
        </div>
      </div>

      <div className={card}>
        <h2 className="text-sm font-black uppercase tracking-widest flex items-center gap-2"><Instagram size={16} className="text-primary" /> Instagram posts on the Home page</h2>
        <p className="text-xs text-muted-foreground">Paste the link of each post or reel to show, one per line (up to {MAX_INSTAGRAM_POSTS}). In Instagram, open the post, tap Share, then Copy link. The first link shows first.</p>
        <label htmlFor="instagram-posts" className={label}>Post links</label>
        <textarea id="instagram-posts" rows={6} value={posts} onChange={e => setPosts(e.target.value)} placeholder="https://www.instagram.com/p/..." className={input} />
        <button onClick={savePosts} disabled={saving === 'posts'} className={saveBtn}>{saving === 'posts' ? 'SAVING…' : 'SAVE POSTS'}</button>
      </div>

      <div className={card}>
        <h2 className="text-sm font-black uppercase tracking-widest flex items-center gap-2"><MessageCircle size={16} className="text-primary" /> Instagram DM automatic replies</h2>
        <p className="text-xs text-muted-foreground">Automatic replies are switched on inside Meta Business Suite: open Inbox, then Automations, and paste these messages into Instant reply, Frequently asked questions and Away message.</p>
        <div className="space-y-3">
          {replies.map(r => (
            <div key={r.title} className="border border-foreground/10 rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-black uppercase tracking-widest">{r.title}</span>
                <button onClick={() => copy(r.text, 'Message')} className="px-3 py-1.5 rounded-lg border border-primary/40 text-primary font-black text-[10px] tracking-widest flex items-center gap-1.5"><Copy size={12} /> COPY</button>
              </div>
              <p className="text-xs text-muted-foreground whitespace-pre-line">{r.text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
