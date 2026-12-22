# NACS deployment and live-data setup

## Current state
This is a deployable static site plus Cloudflare Pages Functions and a Supabase schema. It is **not live or connected to third-party services yet**. The homepage's sample fixtures/player/team/ranking records are fictional demo data. Do not present them as real VRS or FACEIT data.

## Free-tier deployment route
1. Upload the contents of this folder to the repository root (not the enclosing folder).
2. Create a Cloudflare account and choose Workers & Pages → Create → Pages → Connect to Git.
3. Select the NACS repository. Framework preset: None. Build command: leave blank. Build output directory: `/`.
4. Cloudflare Pages will deploy `index.html` and the `/functions` API routes. The generated `*.pages.dev` address is the initial public URL.
5. Create a Supabase project. Open SQL Editor and run `supabase/schema.sql`.
6. In Cloudflare Pages → Settings → Variables and Secrets, add `FACEIT_API_KEY`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `NACS_IMPORT_SECRET`. Mark secret values as encrypted. Never put the service-role key in browser JavaScript or commit `.dev.vars`.

## FACEIT endpoint
After setting `FACEIT_API_KEY`, test `/api/faceit/player?nickname=FACEIT_NICKNAME`. It returns the FACEIT Data API player object and CS2 lifetime stats. A full searchable NACS player directory and leaderboard population still require curated player records and database integration.

## HLTV profile linking
NACS links out to HLTV search and its North American player explorer. For a verified individual player match, store the canonical `hltv_profile_url` and numeric `hltv_player_id` in `public.players`. Do not scrape HLTV or republish its database: HLTV's terms restrict scraping, automated extraction and use of its database to build competing services. Use NACS-owned player records and independently licensed/publicly permitted data sources, with outbound links to HLTV for profile viewing.

## VRS
Use the official Valve Regional Standings publication/export as the source of truth. The `vrs_snapshots` table stores dated snapshots. The protected `/api/admin-vrs-import` endpoint accepts verified rows as JSON. Confirm the official export format and team/roster regional eligibility before importing.

## Authentication and comments
The SQL schema creates Supabase Auth profile records, public read access for visible comments, and authenticated insert/delete-own-comment policies. The current prototype's localStorage comment demo must be replaced with Supabase Auth and database calls in the browser before shared accounts/comments are active. Configure Supabase Auth email confirmation and allowed redirect URLs to the deployed `pages.dev` domain.

## Regional eligibility
A player may qualify if they reside in Canada, the United States or Mexico and actively represent a North American-based team. Nationality is stored separately and must not be used as the sole eligibility test. Keep historical player/team records when eligibility changes.

## Free-tier caveats
Free plans have usage limits, may pause inactive projects, and can change. FACEIT API access/rate limits depend on developer application approval and current API terms. A custom domain is optional and typically costs money; the provider-generated `pages.dev` subdomain is the free starting point.
