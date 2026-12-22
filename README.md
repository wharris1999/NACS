# NACS — North American Counter-Strike

A responsive NACS front-end prototype and initial full-stack deployment scaffold.

## Preview
Open `index.html` in a modern browser.

## Included
- Dark red/white/blue NACS visual identity
- Responsive navigation and persistent match ticker
- Home, rankings, players, teams, matches, tournaments and community views
- Search/filter for demo players and teams
- Server-side live FACEIT player lookup UI (requires FACEIT_API_KEY)
- HLTV outbound search and North American player-explorer links; verified profile URLs can be stored per player
- Local-only comment demonstration
- Cloudflare Pages Functions for FACEIT player lookup and VRS reads/imports
- Supabase schema for profiles, authentication, comments, teams, players, VRS snapshots, matches and tournaments
- Deployment guide and environment-variable template

## Important
This package is not yet deployed and no external service credentials are configured. All records in the visible prototype are fictional demo data. The live FACEIT lookup UI works after deploying and configuring `FACEIT_API_KEY`; real leaderboards still need a curated/imported player directory. Official VRS data needs a verified Valve standings import. Shared user accounts/comments and tournament feeds still require further integration. No API secrets should be committed to GitHub.
