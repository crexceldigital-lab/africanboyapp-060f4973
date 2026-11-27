import poster from '@/assets/promo/black-friday-poster.png.asset.json';

// Black Friday 20% sale: Fri 27 – Sun 29 Nov 2026, ends 23:59 EAT (UTC+3).
export const BLACK_FRIDAY_END = new Date('2026-11-29T20:59:59Z');
export const isBlackFridayActive = (now = new Date()) => now <= BLACK_FRIDAY_END;

export default function BlackFridayPromo({ showPoster = true }: { showPoster?: boolean }) {
  if (!isBlackFridayActive()) return null;
  return (
    <section className="w-full px-4 my-6" aria-label="Black Friday sale">
      <div className="max-w-5xl mx-auto rounded-2xl border border-primary/40 bg-card overflow-hidden shadow-lg">
        <div className="bg-primary text-primary-foreground text-center font-black text-xs sm:text-sm uppercase tracking-widest py-2 px-3">
          🔥 Black Friday Sale: 20% off all items — Friday | Saturday | Sunday
        </div>
        {showPoster && (
          <img src={poster.url} alt="African Boy Black Friday – 20% off all items, Friday to Sunday" className="w-full max-h-[520px] object-contain bg-background" />
        )}
      </div>
    </section>
  );
}
