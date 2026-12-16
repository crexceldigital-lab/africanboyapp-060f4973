import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

/** Site setting that holds the customer support WhatsApp number (international format). */
export const SUPPORT_WHATSAPP_KEY = 'support_whatsapp_number';

let cached: Promise<string | null> | null = null;

/** Digits-only support WhatsApp number from site settings, or null when none is saved. */
export function getSupportWhatsAppNumber(): Promise<string | null> {
  if (!cached) {
    cached = (async () => {
      const { data, error } = await (supabase as any)
        .from('app_settings').select('value').eq('key', SUPPORT_WHATSAPP_KEY).maybeSingle();
      if (error) { cached = null; return null; }
      const digits = String(data?.value || '').replace(/\D/g, '');
      return digits.length >= 8 && digits.length <= 15 ? digits : null;
    })();
  }
  return cached;
}

/** Call after an admin saves a new number so open screens pick it up. */
export function resetSupportWhatsAppCache() { cached = null; }

export function supportWhatsAppUrl(digits: string, message?: string) {
  return `https://wa.me/${digits}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
}

/** "255708787333" -> "+255 708 787 333"; other lengths are shown as +digits. */
export function formatSupportNumber(digits: string) {
  const m = /^(\d{3})(\d{3})(\d{3})(\d{3})$/.exec(digits);
  return m ? `+${m[1]} ${m[2]} ${m[3]} ${m[4]}` : `+${digits}`;
}

export function useSupportWhatsApp(): string | null {
  const [digits, setDigits] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    getSupportWhatsAppNumber().then(d => { if (alive) setDigits(d); });
    return () => { alive = false; };
  }, []);
  return digits;
}
