# IlianaLift Smart Pricing Agent

## Current architecture

The pricing agent runs inside the existing `ilianalift-api` Cloudflare Worker and writes to the existing `ilianalift-app` D1 database. It does not create a second application, Worker, or database.

The daily schedule is **07:30 UTC / 11:00 Asia/Tehran**. The Worker has a scheduled handler and the production Worker schedule is configured for this cron expression.

## Eight pricing groups

- `steel`: steel, sheet, profiles and iron products
- `copper_cables`: copper, cable and wiring
- `motors_drives`: motors, gearboxes and drives
- `controls_electrical`: control panels, boards and electrical equipment
- `doors_cabins_rails`: doors, cabins, rails and accessories
- `currency_imports`: exchange rates and imported components
- `labor_service`: installation, service and repair labor
- `transport_overhead_profit`: transport, overhead and profit

## Data model

Migration `0051_smart_pricing_agent.sql` creates:

- `pricing_items`: canonical item keys, units, currencies, current accepted price and optional link to `equipment_prices`
- `pricing_sources`: provider endpoint, JSON field mapping, reliability score, enablement and auto-accept policy
- `pricing_runs`: scheduled/manual run history and counters
- `pricing_observations`: raw candidate observations with source and timestamp
- `pricing_price_history`: immutable accepted-price history

Migration `0052_pricing_source_secret_binding.sql` adds named Cloudflare Worker secret bindings for protected JSON APIs.

Migration `0053_seed_nerkhara_currency_feed.sql` registers NerkhAra as the first currency observation source and seeds common currency items. Its production source row is initially disabled until the deployed Worker includes the per-source item allowlist adapter.

## Source adapter contract

The first adapter accepts HTTPS JSON APIs. A source mapping declares:

```json
{
  "itemsPath": "data",
  "itemKeyPath": "sku",
  "namePath": "name",
  "pricePath": "price",
  "unitPath": "unit",
  "currencyPath": "currency",
  "publishedAtPath": "updated_at",
  "includeItemKeys": ["item-a", "item-b"]
}
```

A protected API can use `auth_secret_name`; the corresponding secret is stored as a Worker secret, never in D1 or browser code. The adapter rejects non-HTTPS URLs, non-allowlisted hosts, redirects, non-JSON responses, oversized payloads, stale observations, invalid units/currencies and invalid prices.

## Acceptance rules

Automatic acceptance requires all of the following:

1. The item is explicitly enabled for automatic updates.
2. At least two distinct sources report the exact same canonical item key, unit and currency.
3. Every source is rated at least 80/100 and explicitly marked eligible for automatic acceptance.
4. Every observation contains a valid source publication timestamp.
5. The spread between source prices is no more than 5%.
6. The change from the currently accepted price is within the item's configured guardrail (default 20%).

Anything else remains pending for administrator review. A stale or missing source never overwrites an accepted price. The engine never invents or interpolates a market price.

## Admin API

- `GET /api/admin/pricing`
- `GET|POST|PUT /api/admin/pricing/items`
- `GET|POST|PUT /api/admin/pricing/sources`
- `GET /api/admin/pricing/runs`
- `GET /api/admin/pricing/observations?status=pending`
- `POST /api/admin/pricing/observations/:id/review`
- `POST /api/admin/pricing/run`

All routes require the authenticated IlianaLift owner account.

## First verified source: NerkhAra

- Endpoint: `https://nerkhara.com/api/v1/latest.json`
- Format: JSON
- Update cadence stated by provider: every 10 minutes
- Authentication: none
- Commercial use: provider states commercial use is permitted with attribution and preservation of observation time
- Data type: Tehran free-market exchange rates, not official Central Bank rates and not a firm supplier quote
- Integration mapping: `items[].id`, `items[].name.fa`, `items[].price`, `items[].unit`, `items[].updated_utc`
- Source page: https://nerkhara.com/api/

The first source is not sufficient for automatic price acceptance by itself. A second independent source (for example, AlanChand with a provider-issued API token) must be verified before exchange-rate items can update automatically.

## Current limitations / next work

- The generic JSON adapter is implemented; provider-specific HTML scraping is deliberately not enabled.
- Currency is the first source group. Steel, copper/cables and elevator components still need confirmed provider APIs, exact product identifiers and usage terms.
- Labor, installation, service, transport, overhead and profit should use official tariff tables and IlianaLift's own cost rules rather than scraped retail prices.
- Before a provider is enabled, verify its real response shape, update timestamp, unit, license/attribution, rate limits and uptime.
- After source verification, map tracked items to existing `equipment_prices` IDs so accepted IRT prices can update the existing catalogue.
- Release the Worker only after the current GitHub quality workflows pass and a production smoke check confirms the existing auth and engineering endpoints remain healthy.
