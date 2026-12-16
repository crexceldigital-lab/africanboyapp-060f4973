import { describe, it, expect } from 'vitest';
import { instagramEmbedUrl, normalizePixelId, parseInstagramPosts, MAX_INSTAGRAM_POSTS } from '@/lib/siteSettings';

describe('Meta Pixel ID', () => {
  it('accepts only an all-digit ID', () => {
    expect(normalizePixelId(' 123456789012345 ')).toBe('123456789012345');
    expect(normalizePixelId('')).toBeNull();
    expect(normalizePixelId('G-AFRICANBOY1')).toBeNull();
    expect(normalizePixelId("123456789');alert(1)//")).toBeNull();
  });
});

describe('Instagram post links', () => {
  it('turns post and reel links into embeddable addresses', () => {
    expect(instagramEmbedUrl('https://www.instagram.com/p/Cabc123_-x/?igsh=abc')).toBe('https://www.instagram.com/p/Cabc123_-x/embed');
    expect(instagramEmbedUrl('https://instagram.com/africanboy_brand/reel/Dxyz98765/')).toBe('https://www.instagram.com/reel/Dxyz98765/embed');
  });
  it('rejects links that are not Instagram posts', () => {
    expect(instagramEmbedUrl('https://www.instagram.com/africanboy_brand/')).toBeNull();
    expect(instagramEmbedUrl('https://evil.example/p/Cabc12345/')).toBeNull();
    expect(instagramEmbedUrl('javascript:alert(1)')).toBeNull();
  });
  it('drops invalid and repeated links and caps the list', () => {
    const many = Array.from({ length: 20 }, (_, i) => `https://www.instagram.com/p/POST${10000 + i}/`);
    expect(parseInstagramPosts(JSON.stringify(many))).toHaveLength(MAX_INSTAGRAM_POSTS);
    expect(parseInstagramPosts(JSON.stringify(['https://www.instagram.com/p/AAAAA1/', 'nope', 'https://www.instagram.com/p/AAAAA1/?x=1']))).toEqual(['https://www.instagram.com/p/AAAAA1/embed']);
    expect(parseInstagramPosts('not json')).toEqual([]);
  });
});
