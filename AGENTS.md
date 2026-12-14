<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules (Punto Fitness)
- Public pages keep the footer in content flow, with safe-area space reserved by the existing shell; footer contacts reuse the storefront query and channelHref validation. Why: short pages avoid artificial gaps and never expose invalid contact links.
- Brand descriptions are nullable fields on brands, edited through the existing admin panel and read through storefront; brand catalog links use an exact brand search filter excluding preview products. Why: published brand pages and the home band share real owner-managed content without presenting demos as inventory.
- Brand logo scale is persisted per row; the shared BrandLogo measures transparent bounds, preserves proportions and caps visible artwork to the same fixed stage in the band, brand page and admin preview. Start the marquee only after eager images decode. Why: owner-controlled sizing stays unclipped and animated duplicates never depend on lazy loading.
- Storefront data comes from one server fn (`getStorefront` in src/lib/storefront.functions.ts) cached under the `["storefront"]` query key; every page reads it so catalog, detail and cart share one source.
- Public storefronts return exclusively published database products, never prototype/demo fallbacks; empty or failed reads return no products. Keep demo fixtures internal to tests; resolve stale cart lines without cached photos or prices. Why: unverified inventory must never reach shoppers, with or without labels.
- Orders are created only through the `place_order` SECURITY DEFINER RPC, which reads prices from the database; the UI shows «Pedido registrado» only after it returns a code. Why: client prices are untrusted.
- Cart persists in localStorage key `pf_cart` as `{version, items}` validated by src/lib/cart-logic.ts (qty 1–20); customer form data is never stored in the browser.
- Admin is /admin with email/password; only the verified owner email can claim admin via `claim_first_admin()`. Roles live in `user_roles`.
- Public contact channels render only when enabled and validated by `channelHref`; omit unconfigured channels. Why: shoppers see real contact destinations without placeholders.
- Store media uploads use the private store-media bucket, immutable random entity paths, admin-role RLS and re-encoded raster files; /api/public/media serves only references in published products/brands, active bundles or current home settings after checking public rows. Detached files are retained rather than deleted, protecting shared references. Why: workspace policy blocks public buckets and draft images must remain private.
- Products are saved atomically through save_admin_product with invoker RLS, and publication requires category, image and a positive-price active variant; home content uses validated store_settings defaults. Why: partial writes must not expose incomplete products and owner edits must survive refresh.
- Catalog URL search params use a hand-written validator (zod v4 is installed; @tanstack/zod-adapter needs zod 3).
- Admin bootstrap: `claim_first_admin()` only grants admin to the verified owner email hard-coded in the function, under an advisory lock plus a unique partial index allowing one bootstrap admin; UI shows the claim button only when `can_claim_admin()` is true. Why: first-signup takeover risk.
- `place_order` rejects repeated variants, >60 units, >3 orders/phone/hour and >40 orders/10 min, and returns the existing code for an identical order within 15 min. Stock is checked, never reserved. Why: anonymous RPC abuse.
- Retired recommendations redirect to catalog; retired favorites redirect to account without accessing or deleting old local favorites. Why: preserve old URLs without keeping removed features.
- Mobile navigation is mounted once in the root shell and resolves active destinations and visibility through mobile-navigation.ts; both the navigation and its reserved safe-area bottom space are excluded from /admin and its descendants, and its stacking stays below dialogs. Why: public route transitions preserve the moving indicator without obscuring content or adding storefront controls to administration.
- Shopper theme: dark is default; `html[data-theme]` is set before paint by THEME_BOOT_SCRIPT (src/lib/theme.ts, key `pf_theme`, stored choice > system preference; "Usar configuración del dispositivo" removes the key and follows matchMedia live) and light overrides live only as tokens in styles.css. Why: no wrong-theme flash on SSR and components stay token-only.
- Mobile navigation has exactly Home, Explore and Account; product detail activates Explore and cart/order/contact/addresses activate Account. Why: subordinate workflows stay accessible without adding destinations.
- Customer accounts and admin share one verified Auth provider; role checks remain separate, and sign-out cancels queries and clears private cache before leaving. Why: preserve admin authorization while avoiding stale cross-account data.
- Customer addresses use owner-only RLS, a five-address limit and an invoker RPC for atomic default selection; checkout copies a selected address into memory only. Why: personal addresses must never be public or stored in browser storage.
- Product cards show photos with object-contain on a `product-stage` surface. Why: owner photos must never be cropped destructively.
- Loyalty: points are credited only by admin_close_sale (idempotent via unique ledger kind per order); redemption reserves at place_member_order and releases on admin_cancel_order; a trigger locks loyalty columns/terminal statuses outside these RPCs. Why: no double credit or double spend.
