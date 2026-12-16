import { supabase } from '@/integrations/supabase/client';

/** Public site settings an Admin edits in Admin → Instagram & Meta. */
export const META_PIXEL_KEY = 'meta_pixel_id';
export const INSTAGRAM_POSTS_KEY = 'instagram_feed_posts';
export const INSTAGRAM_PROFILE_URL = 'https://www.instagram.com/africanboy_brand/';
export const INSTAGRAM_HANDLE = '@africanboy_brand';
export const MAX_INSTAGRAM_POSTS = 12;

const cache = new Map<string, Promise<string | null>>();

/** Value of a public setting, or null when it is not saved or cannot be read. */
export function getPublicSetting(key: string): Promise<string | null> {
  let hit = cache.get(key);
  if (!hit) {
    hit = (async () => {
      const { data, error } = await (supabase as any)
        .from('app_settings').select('value').eq('key', key).maybeSingle();
      if (error) { cache.delete(key); return null; }
      return data?.value ? String(data.value) : null;
    })();
    cache.set(key, hit);
  }
  return hit;
}

export function resetPublicSettingCache(key: string) { cache.delete(key); }

/** A Meta Pixel ID is a number of 8 to 20 digits; anything else is rejected. */
export function normalizePixelId(raw: string | null | undefined): string | null {
  const id = String(raw ?? '').trim();
  return /^\d{8,20}$/.test(id) ? id : null;
}

/** Turns an Instagram post or reel link into the address of its embeddable view. */
export function instagramEmbedUrl(link: string): string | null {
  const m = /^https?:\/\/(?:www\.)?instagram\.com\/(?:[A-Za-z0-9_.]+\/)?(p|reel|reels|tv)\/([A-Za-z0-9_-]{5,})/.exec(String(link).trim());
  if (!m) return null;
  const kind = m[1] === 'reels' ? 'reel' : m[1];
  return `https://www.instagram.com/${kind}/${m[2]}/embed`;
}

/** Saved list of post links -> unique embeddable addresses, in the saved order. */
export function parseInstagramPosts(raw: string | null | undefined): string[] {
  let list: unknown = [];
  try { list = JSON.parse(raw || '[]'); } catch { list = []; }
  if (!Array.isArray(list)) return [];
  const out: string[] = [];
  for (const item of list) {
    const url = instagramEmbedUrl(String(item));
    if (url && !out.includes(url)) out.push(url);
    if (out.length >= MAX_INSTAGRAM_POSTS) break;
  }
  return out;
}
