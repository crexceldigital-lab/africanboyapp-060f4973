import { describe, expect, it } from 'vitest';
import { formatSupportNumber, supportWhatsAppUrl } from '@/lib/supportContact';

describe('customer support contact links', () => {
  it('opens the official WhatsApp number with optional message safely encoded', () => {
    expect(supportWhatsAppUrl('255708787333')).toBe('https://wa.me/255708787333');
    expect(supportWhatsAppUrl('255708787333', 'Hello & thank you')).toBe('https://wa.me/255708787333?text=Hello%20%26%20thank%20you');
  });
  it('shows the customer support number in the requested international format', () => {
    expect(formatSupportNumber('255708787333')).toBe('+255 708 787 333');
  });
});
