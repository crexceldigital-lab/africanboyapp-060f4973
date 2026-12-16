import { canTrack, onConsentChange } from './consent';
import { getPublicSetting, META_PIXEL_KEY, normalizePixelId } from './siteSettings';

/**
 * Meta Pixel for Instagram and Facebook ads.
 * The Pixel ID is a site setting; nothing loads without an ID, and nothing is
 * sent unless the visitor's advertising permission allows it.
 */
type Fbq = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue?: unknown[][];
  push?: unknown;
  loaded?: boolean;
  version?: string;
};
declare global {
  interface Window { fbq?: Fbq; _fbq?: Fbq }
}

type Call = [string, string, Record<string, unknown>?, Record<string, unknown>?];

let started = false;
let state: 'pending' | 'on' | 'off' = 'pending';
let pixelId: string | null = null;
let waiting: Call[] = [];

function install(id: string) {
  if (!window.fbq) {
    const fbq: Fbq = function (...args: unknown[]) {
      if (fbq.callMethod) fbq.callMethod.apply(fbq, args);
      else fbq.queue!.push(args);
    };
    fbq.push = fbq;
    fbq.loaded = true;
    fbq.version = '2.0';
    fbq.queue = [];
    window.fbq = fbq;
    if (!window._fbq) window._fbq = fbq;
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(script);
    window.fbq('init', id, {}, { agent: 'lovable' });
  } else {
    window.fbq('consent', 'grant');
  }
}

async function decide() {
  if (!pixelId) { state = 'off'; waiting = []; return; }
  const allowed = await canTrack('advertising');
  if (allowed) {
    const first = state !== 'on';
    install(pixelId);
    state = 'on';
    if (first) {
      window.fbq!('track', 'PageView');
      for (const call of waiting) send(call);
    }
  } else {
    if (state === 'on') window.fbq?.('consent', 'revoke');
    state = 'off';
  }
  // Events held back while permission was unknown or refused are never replayed later.
  waiting = [];
}

function send([event, name, params, options]: Call) {
  if (options) window.fbq?.(event, name, params || {}, options);
  else window.fbq?.(event, name, params || {});
}

/** Call once at startup. Safe to call when no Pixel ID is saved. */
export function initMetaPixel() {
  if (started || typeof window === 'undefined') return;
  started = true;
  getPublicSetting(META_PIXEL_KEY).then((value) => {
    pixelId = normalizePixelId(value);
    void decide();
    onConsentChange(() => { void decide(); });
  });
}

/** Sends a standard Meta event. `eventId` lets Meta ignore a repeat of the same outcome. */
export function pixelTrack(name: string, params: Record<string, unknown> = {}, eventId?: string) {
  if (typeof window === 'undefined') return;
  const call: Call = ['track', name, params, eventId ? { eventID: eventId } : undefined];
  if (state === 'on') send(call);
  else if (state === 'pending' && waiting.length < 50) waiting.push(call);
}

/** Test helper. */
export function __resetMetaPixelForTests() {
  started = false; state = 'pending'; pixelId = null; waiting = [];
}
