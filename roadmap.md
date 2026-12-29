# Monitoring findings
# Inventory correction
- [x] Zero Nigeria stock without moving units into Tanzania.
- [x] Show assigned-store stock in New Sale and validate combined cart quantities (Admin preview: Khaki shorts 4, not 29).
- [x] Deduct tracked sizes on sales and restore only deducted sizes on voids; live arithmetic and authenticated gateway validation checked without creating sales.
- [x] Verify preview and regression tests (161 tests pass; clean build; review findings corrected).
- [ ] Owner: physically count previously mismatched sizes; no counts will be invented.

- [x] Fix remaining preview errors and confirm the site opens (build OK; no browser errors; 35 targeted checks passed).
- [ ] Verify and fix relative product images in Fit Me.
- [x] Verify proposals table exists (already repaired; two saved offers).
- [ ] Fix database-backed legacy review actions and save failures.
- [ ] Handle all agreement download failures visibly.
- [ ] Complete original monitoring verification (35 targeted tests pass; full suite has outdated programme expectations; signed-in admin and real-photo try-on verification remain pending).

# Wholesale proposal improvements
- [x] Improve existing PDF layout, goods-only totals, notices and signature fields.
- [x] Ensure downloads use saved offers and approved information, without invented fallback data.
- [x] Resolve current preview errors and run relevant tests (35 passed; preview build OK).
- [x] Generate real-offer and long-list PDFs; visually inspect every page and verify admin download (2-page real offer and 6-page stress test; corrected wrapped SKUs, crowded notices and unsupported representative claims).
# WhatsApp Business connection
- [x] Save customer support WhatsApp number in site settings and update menu/agent links.
- [x] Use the same number for Call Us and footer; check both in preview.
- [x] Connect WhatsApp Business and submit paid-order confirmation and status-update templates.
- [ ] Enable automated order confirmation/status sending after Meta approves templates; require explicit customer opt-in, verified payment events, server-only credentials and duplicate protection. No automated customer sends are active yet.
- [ ] Send one test message to the user-approved +255627997928 after Meta approval. Both templates were still PENDING on 16 Dec 2026; no message sent, delivery unverified.
# Instagram and Meta
- [x] Product catalog feed for Instagram Shopping (119 active products, TZS prices, Tanzania stock); link shown in Admin → Instagram & Meta.
- [x] Meta Pixel code with Admin Pixel ID field; reports page visits, product views, add to cart, checkout started and paid orders. Off until an ID is saved; off for Europe/UK/Canada visitors (owner chose no pop-up).
- [x] Home "Follow @africanboy_brand" section showing Admin-chosen post links; Admin screen with ready DM reply texts.
- [ ] Owner: add the feed link in Meta Commerce Manager and connect the catalog to the Instagram account (waits on Meta account access and shopping approval).
- [ ] Save the real Pixel ID, publish, then confirm events arrive in Meta Events Manager (waits on Meta account connection / Pixel ID).
- [ ] Server-side purchase reporting to Meta (waits on the Meta ads account being connected to this project).
- [ ] Privacy page that names Meta sharing; the footer "Privacy Policy" is plain text today (waits on the owner's policy details).
- [ ] Admin → Instagram & Meta screen not yet checked while signed in as Admin.
