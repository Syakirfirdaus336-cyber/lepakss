# OutSpot
React + TypeScript + Tailwind, with Google Places API (New). Needs Node 22.9+.

## Run
    npm install
    cp .env.example .env    # optional; without a key you get demo data
    npm run dev             # http://localhost:5173
    npm run build && npm start   # production, http://localhost:3000

## Keys
- `GOOGLE_PLACES_API_KEY`: enable billing and **Places API (New)**; restrict the key to that API. It stays on the server.
- `VITE_GOOGLE_MAPS_BROWSER_KEY` (optional): street map via Maps JavaScript API. It is public, so restrict it by HTTP referrer. Without it the map view is a distance radar.

GPS needs HTTPS or localhost, so a phone opening your computer's IP over plain HTTP must type a location.

## Behaviour
- Budget is in RM, per person or for the whole group. Price-level estimates live in `src/places.ts`.
- Places with unknown or non-RM prices are kept and ranked lower on budget fit.
- Ranking: 45% budget, 30% distance, 25% rating.
- Google returns up to 20 places per category per search.
- Favorites store place IDs in this browser.

## Before going public
Add rate limiting to `/api/*` (each call can cost money), set Google quota limits, and review the Places API display and attribution policies.
