import { describe, it, expect, vi, beforeEach } from 'vitest';

const canTrack = vi.fn();
const getPublicSetting = vi.fn();
vi.mock('@/lib/consent', () => ({ canTrack: (...a: unknown[]) => canTrack(...a), onConsentChange: () => () => {} }));
vi.mock('@/lib/siteSettings', async (orig) => ({ ...(await orig<any>()), getPublicSetting: (...a: unknown[]) => getPublicSetting(...a) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));

import { initMetaPixel, pixelTrack, __resetMetaPixelForTests } from '@/lib/metaPixel';

const flush = () => new Promise((r) => setTimeout(r, 0));

describe('Meta Pixel permission', () => {
  beforeEach(() => {
    __resetMetaPixelForTests();
    delete (window as any).fbq; delete (window as any)._fbq;
    document.head.querySelectorAll('script[src*="fbevents"]').forEach((s) => s.remove());
    canTrack.mockReset(); getPublicSetting.mockReset();
  });

  it('does not load without a saved Pixel ID', async () => {
    getPublicSetting.mockResolvedValue(null); canTrack.mockResolvedValue(true);
    initMetaPixel(); pixelTrack('AddToCart', { value: 50000, currency: 'TZS' });
    await flush();
    expect(window.fbq).toBeUndefined();
    expect(document.head.querySelector('script[src*="fbevents"]')).toBeNull();
  });

  it('does not load or send when advertising permission is not given', async () => {
    getPublicSetting.mockResolvedValue('123456789012345'); canTrack.mockResolvedValue(false);
    initMetaPixel(); pixelTrack('Purchase', { value: 50000, currency: 'TZS' }, 'purchase:o1');
    await flush();
    expect(window.fbq).toBeUndefined();
  });

  it('loads with the saved ID and sends the purchase once permitted', async () => {
    getPublicSetting.mockResolvedValue('123456789012345'); canTrack.mockResolvedValue(true);
    initMetaPixel(); pixelTrack('Purchase', { value: 50000, currency: 'TZS' }, 'purchase:o1');
    await flush();
    const calls = (window.fbq as any).queue as unknown[][];
    expect(calls[0]).toEqual(['init', '123456789012345', {}, { agent: 'lovable' }]);
    expect(calls).toContainEqual(['track', 'PageView']);
    expect(calls).toContainEqual(['track', 'Purchase', { value: 50000, currency: 'TZS' }, { eventID: 'purchase:o1' }]);
  });
});
