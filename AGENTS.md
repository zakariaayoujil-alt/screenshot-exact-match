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
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- **Access control lives in the database.** Every table has row-level security keyed on `public.user_roles`; `src/lib/permissions.ts` mirrors it only to decide what the dashboard shows. Why: hiding a button is not protection.
- **Public writes go through narrow doors.** Visitor forms (membership, submissions, event registration) use insert-only policies and visitors never set a status. Why: the browser is never trusted with status or approval.
- **No commerce code.** No product, price, cart, order or payment routes, code or roles; the old `products`, `orders` and `order_items` tables are retired and closed to every app role, and the `store_manager` enum value is blocked by a check on `user_roles`. Why: the owner made the site a non-commercial artistic community.
- **Staff uploads go to the private `media` bucket and are served by `/api/public/media/$`**, which only returns picture and video types. Visitor files go to the private `submissions` bucket. Why: public buckets are blocked in this workspace and visitor files must stay private until approved.
- **All visitor-facing text comes from `src/lib/i18n/{en,fr}.ts`**; database content has optional `*_fr` columns read with `pick()`. Why: a new language is one dictionary file. The staff dashboard is English only.
- **Server-loaded query data is passed to the browser through the router's `dehydrate`/`hydrate` in `src/router.tsx`.** Why: `@tanstack/react-router-ssr-query` needs a newer router than the template pins.
- **Event times are stored and shown as venue clock time (UTC components, no zone conversion).** Why: server and browser time-zone data disagree and caused hydration mismatches.
- **Supplied media live as CDN pointers under `src/assets/`** and are imported through `src/lib/assets.ts`.
- **Staff accounts are created, edited and deleted only by the server functions in `src/lib/accounts.functions.ts`**, which confirm the caller is a president with the caller's own session before touching the admin client; sign-in is email and password only, with no public sign-up. Why: the owner wants a simple internal access list and no outside sign-in providers.
