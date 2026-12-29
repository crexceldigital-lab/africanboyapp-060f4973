# Architecture Decisions

- Fit Me resolves catalogue image paths against the current site origin before invoking the provider; image services require explicit URL schemes.
- Legacy application reviews read and confirm writes in the database before updating the browser cache; cached IDs must never determine whether a saved applicant exists.

- Wholesale proposals reuse the existing jsPDF/AutoTable generator with embedded Unicode fonts and measured page blocks; this keeps downloads consistent and prevents clipped international text.
- Proposal downloads persist and read back `agent_commercial_offers` before exporting; arithmetic is centralized and cached drafts are never treated as confirmed database writes.
- Offer-specific optional commercial fields live in `commercial_terms` JSON on the existing offer record; this preserves partner terms without parallel tables.

- Store newly uploaded catalogue imagery as Lovable CDN asset pointers under `src/assets/products`; this keeps product media durable without adding large binaries to the repository.- International orders live in `international_order_requests`, created only via the `create_international_request` RPC (server re-prices items); guests access their request by reference + private access token. Why: prevents price tampering and exposing requests to others.
- Admin-editable shop settings (e.g. international WhatsApp number) live in `app_settings`, with `is_public` controlling anonymous reads. Why: no phone numbers hardcoded in the frontend.
- Manual stock adjustments are limited to Admins and the store's active Store Manager through `adjust_store_inventory`; POS sales/voids remain service-role-only through the authenticated `pos-operations` gateway. Per-store totals and size counts come from `product_store_availability`; sales deduct recorded sizes and mark them for safe void restoration. Why: one store-scoped source, audited adjustments, and no inflation when voiding historical sales.
- Product purchasing price (`products.cost_price`) is column-revoked from anon/authenticated; read products with `PRODUCT_PUBLIC_COLUMNS` (never `select('*')`) and load costs only via the admin-only `admin_get_product_costs` RPC. Why: purchasing prices must never reach the public API.
- Customer support WhatsApp and call links read `support_whatsapp_number` from `app_settings` through `src/lib/supportContact.ts`; hide the link until the setting loads. Why: one admin-editable number, no numbers hardcoded in screens.
- `stores` rows are readable only by admins and assigned staff; public screens resolve a visitor's store with the `get_store_id_for_country` RPC, never a direct `stores` read. Why: store phone, email and address must not reach the public API.
- The Meta Pixel ID (`meta_pixel_id`) and Home Instagram post links (`instagram_feed_posts`) are public `app_settings` read through `src/lib/siteSettings.ts`; the Pixel sends only via `pixelTrack` in `src/lib/metaPixel.ts`, gated by `canTrack('advertising')` from `src/lib/consent.ts`. Why: admin-editable IDs, and no ad tracking without permission.
- Meta events are fired from the shared helpers in `src/lib/analytics.ts` with product `id` as `content_ids`, matching the `meta-product-feed` function's `g:id`. Why: catalog ads and Instagram tags only match when both use the same product ID.
