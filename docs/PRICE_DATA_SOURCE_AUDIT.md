# IlianaLift price-feed source audit

Audit date: 2026-12-16  
Market: Iran  
Display currency: IRR (تومان display; store integer toman values)

## Decision

Do not publish scraped prices automatically yet. The public pages below expose useful prices, but this audit did not establish a stable, documented API, a permitted automated feed, or a tested machine-readable contract for any of them. A visible price is not sufficient evidence that a source is safe for unattended ingestion.

The safe first release is **candidate collection -> normalization -> product matching -> admin approval -> public publication**. Source observations must never overwrite `equipment_prices.price_toman` until an owner explicitly approves them.

## Candidate sources

| Source | Evidence visible on 2026-12-16 | Strength | Risk / limitation | Initial status |
|---|---|---|---|---|
| Marketban elevator category | Lists 2,542 items, multi-store counts, prices and per-item update timestamps. Examples include elevator door locks, contacts, motor oil, controllers and motors. | Broad market coverage; multi-seller comparison; timestamps. | Aggregator listing is not a manufacturer quote. Exact model/packaging/unit and seller-level offer need to be retained. No documented API or scraping permission verified. | Candidate for read-only observation; not approved for unattended scraping. |
| Ziarilift product catalogue | Product-level names/specifications and prices; page states last update 4 days ago for one group and 2 weeks ago for another. Some items are unavailable or contact-only. | Stronger product identity and explicit update recency. | Different groups have different update dates; unavailable/contact-only must not be interpreted as zero. No documented API verified. | Best first supplier candidate; request feed/API or written permission. |
| Esکان فراز دلتا price list | Curated equipment list with 115 products, availability, model identifiers and visible prices. | Useful for specialized components and model-level matching. | Some extracted page content appears to mix product headings/specifications; parser must validate each product card. No API verified. | Candidate; manual validation required before adapter. |
| Novin Pooya Lift shop | Visible prices for boards, door parts, rails, cables and accessories. | Useful breadth across common components. | Some prices may lack last-updated date, stock can change. | Secondary candidate; manual validation required. |
| Asanbar724 | Broad product categories; explicit warning that prices fluctuate and customers should contact before payment. | Useful catalogue and product identity. | The supplier itself warns that displayed prices may not be final/current. | Reference only; do not ingest as current price unless confirmed. |
| News articles / Telegram posts | Historical or dated price lists. | Useful for market trend context. | Not dependable current offers; posts can be old, units/specifications incomplete. | Exclude from live price feed. |

## Required controls before enabling a source adapter

1. Obtain and record a documented API/feed or explicit permission for automated collection. Do not bypass login, anti-bot controls, CAPTCHAs or access restrictions.
2. Keep the source URL, seller name, source product title, source product URL, observed timestamp, source update timestamp, stock state, original currency/unit and raw response fingerprint.
3. Normalize prices to integer toman only after checking currency and unit. Never silently convert rial/toman or per-piece/per-meter/per-set prices.
4. Match on brand + model + technical attributes (e.g. power, capacity, speed, suspension ratio, dimensions, rail type, cable cores/section). Fuzzy name similarity alone is insufficient.
5. Keep each seller offer separate. Do not average unrelated variants or different sellers into a fabricated market price.
6. Mark unavailable, contact-only, stale, malformed, and ambiguous observations as non-publishable.
7. Detect outliers and large changes; route them to manual review.
8. Admin approval must be explicit and auditable. Store approved price, approver, approval timestamp and the exact source observation.
9. Public API returns only the latest approved price. Pending/rejected observations are never public.
10. If a source has no successful refresh within its configured freshness window, hide the price or show “برای استعلام تماس بگیرید”; do not continue presenting a stale value as current.

## Recommended rollout

- Phase 1: request supplier feeds/permission from Ziarilift and Esکان فراز دلتا; verify Marketban's terms/API and seller-level offer semantics.
- Phase 2: build source adapters only for sources with stable and permitted access. Start in dry-run mode and collect observations without changing public prices.
- Phase 3: compare at least 30 real observations per source against the supplier page and manually validate product matching.
- Phase 4: enable the owner approval queue; keep automatic public publication disabled.
- Phase 5: only consider auto-approval for narrowly defined, low-risk commodity SKUs after a sustained accuracy record. Branded motors, drives, controllers, doors and imported parts should remain approval-gated.

## Existing IlianaLift data model

The current catalogue stores one `price_toman` and `show_price` flag on `equipment_prices`. This is not sufficient for source-level observations, history, seller comparison, freshness, or approval audit. The next implementation step is a separate observation/history model; do not overload the current product price columns.

## Sources reviewed

- Marketban elevator prices: https://www.marketban.com/list/tools/لوازم-و-مصالح-ساختمانی/آسانسور
- Ziarilift catalogue: https://ziarilift.com/cat-product/all-products/
- Esکان فراز دلتا prices: https://www.ef-delta.com/prices/
- Novin Pooya Lift: https://novinpooyalift.com/product-category/elevator/
- Asanbar724 shop: https://shop.asanbar724.com/
- Aria Trading catalogue: https://aria-trading.com/shop/
