# My India Bucket List 🇮🇳

A personal, frontend-only India travel explorer, interactive map and lifetime bucket list.
*Discover India. Experience Its Culture. Taste Its Food. Live Your Travel Dreams.*

Built with plain **HTML5, CSS3, Vanilla JavaScript (ES6+), JSON data, Leaflet.js + OpenStreetMap, and browser localStorage**. No backend, no framework, no build step, no accounts.

## Run it

Static hosting or any local server works, e.g. from this folder:

```
npx serve .
# or
python -m http.server 8000
```

Then open the printed URL. Opening `index.html` directly as a file also works (curated data and state boundaries are embedded as a fallback in `js/data-embedded.js` and `js/india-states.js`), though a local server is recommended so the JSON files in `data/` are used and localStorage persists reliably.

Top-level pages such as `states.html`, `india-map.html` or `bucket-list.html` are entry points that open the app at the matching section.

## What's inside

- **Home** — hero with global search, dynamic statistics (28 states, 8 UTs, destinations, bucket list, visited, states/UTs explored, foods tried, culture, UNESCO), progress, Continue Exploring, Upcoming Trips, Featured Destinations, States & UTs, regions, foods, culture, festivals, UNESCO, wildlife, mountains/beaches/waterfalls, hidden gems, experiences, memories and recently viewed. Everything is calculated from your saved data.
- **Explore India** — a hub by region (North, South, East, West, Central, Northeast) and by interest.
- **States & UTs directory (36)** — a profile per region with capital, languages, introduction, history, destinations, UNESCO sites, cities/districts from records, natural attractions, wildlife, traditional textiles recorded, crafts, foods, culture, festivals, experiences, photo gallery and an embedded map.
- **Destination Explorer (111 places)** — filter by state/category, search and sort; detail pages with best season, duration, budget guidance, tips, activities, photo gallery, map, Google Maps directions, official tourism link, nearby suggestions, bucket-list add, visited mark and personal notes.
- **Interactive India Map** — Leaflet/OpenStreetMap with all 36 state/UT boundaries (Natural Earth, simplified) plus destination markers coloured by status (visited green, bucket-list terracotta, hidden-gem purple). Click a state for a popup with capital and destination count, click a marker for a detail panel; filters by state/category/status/search; boundary show/hide; graceful loading/error/retry.
- **Food Explorer (102 dishes)** — the "100 Indian Foods Challenge" with live progress, searchable/filterable by state and category, ingredients, where to try and source links, tried/bucket marks.
- **Culture Explorer** — dance, music, arts & crafts, festivals and heritage walks with where to experience them, related festivals, state profile links and bucket-list saving.
- **Arts & Crafts** — dedicated explorer with honest GI (Geographical Indication) status: a craft is only labelled GI-tagged when that has been verified; otherwise it says so plainly.
- **Festivals** — festival calendar with a year-at-a-glance strip, month/state filters, fixed vs variable date labels, bucket-list and experienced marks, and planner integration.
- **Wildlife & Nature** — national parks, sanctuaries and tiger reserves with ecosystem, notable wildlife, official info and visit notes, plus lakes, waterfalls, mountains and forests from the destination database.
- **UNESCO Heritage** — inscribed sites only, with year, category, source links, map links, visited marks and a separate Tentative List explanation.
- **Hidden India** — hidden-gem destinations with state/category filters and a responsible-travel notice.
- **Photo Gallery** — 11 categories (Landscapes, Monuments, Temples, Forts, Beaches, Mountains, Wildlife, Food, Festivals, Culture, Handicrafts); only openly licensed or permitted photos with attribution are shown, and empty categories stay honestly empty.
- **My Bucket List** — the 10 collections from the brief (Places to visit, Food to taste, Festivals to experience, Culture to explore, Arts and crafts to discover, Wildlife and nature, Heritage destinations, Adventure experiences, Spiritual experiences, Hidden places) plus custom collections, priority, target date, 5-star rating, notes, search, filters and sorting. Duplicates are prevented. Persisted in localStorage (`mibl_v1`).
- **Passport & Stamps** — a digital stamp for each of the 36 states/UTs, earned by exploring, with the "Explore All 28 States + 8 Union Territories" challenge and overall progress.
- **Travel Planner** — multi-destination trips, dates, day-wise itinerary, transport/stay/food/activity budget, upcoming/completed separation, route map, Google Maps route link, edit/delete, print and JSON export.
- **Road Trip Planner** — build a route stop by stop, reorder stops, see it on the map, open it in Google Maps, save/edit/delete plans with estimated budgets and notes. Distances are not estimated offline.
- **Hotels & Stays** — 470 real accommodation records across all 28 states and 8 UTs (OpenStreetMap data): luxury, heritage, homestays, campsites, hill stays, hostels and more. Search by destination/state, filter by type, star category and amenities, sort, map discovery with hotel markers, detail pages with nearby attractions and directions, comparison of up to 3 stays, and a saved-stays wishlist with notes, shortlists, planned dates and travel-plan attachment. Ratings, prices and availability are marked "Not verified" because no reliable source provides them offline.
- **Exploration Challenges** — built-in challenges for all 28 states, all 8 UTs, 100 foods, UNESCO sites, 25 festivals, 50 waterfalls, 25 national parks and 50 crafts, each calculated live, plus custom challenges you create and tick yourself. Targets adapt honestly to the verified records available offline.
- **Budget Tracker** — estimated vs actual spending per trip and category (transport, accommodation, food, activities, other), personal budget caps, accommodation/transport notes and live summaries.
- **Passport report** — download a plain-text India Passport report of stamped and remaining regions from the Passport page.
- **Travel Journal / Scrapbook** — memories with title, destination, state, date, rating, photo URL/upload (photos stored in IndexedDB when available), experience, favourite moments, food/culture notes and personal notes; search, gallery and timeline; edit/delete.
- **Progress Dashboard** — live bars for states, UTs, destinations, foods, culture, UNESCO, wildlife, crafts, festivals and total completed experiences, plus achievement badges from First Destination to India Explorer.
- **Universal Search** — instant results across states, destinations, foods, culture, festivals, crafts, wildlife, UNESCO and railways, with state/type/status filters, recent searches, suggestions and a clear button.
- **Surprise Me** and **Compare Destinations** — random discovery across seven record kinds, and a side-by-side comparison of two destinations.
- **Settings & Data** — light/dark theme, traveller name, currency, JSON export, validated import with confirmation, storage usage, and a confirmed reset. **Important:** localStorage is device/browser-only — there is no cloud sync, and clearing browser storage erases this data. Export a backup to keep it safe.

## Data honesty

The database is a curated subset sourced from official portals (Ministry of Tourism / Incredible India, UNESCO, Indian Railways, state tourism departments) and Wikimedia Commons for openly licensed photographs. Coordinates are approximate town/monument-level positions for well-known places; records without reliable coordinates say so. Train durations are indicative only — confirm schedules/fares officially. Photographs are published only when the URL was verified and a licence/attribution is recorded; anything unverified is shown as a pending placeholder, never as a broken or unrelated image. Categories and counts are data-driven: when no verified record exists for a category, the UI says so instead of inventing one.

## Hotels data

Hotel records come from OpenStreetMap (via the Overpass API, ODbL) and ship as static JSON in `data/hotels.json`. Names, coordinates, addresses, websites and phones are OSM tags, attributed to OpenStreetMap contributors with a link to each OSM record. Categories are derived from OSM tourism tags, star tags and property-name heuristics, and are labelled as such. Official websites were checked on 19 Dec 2026: reachable ones are offered as links, unreachable ones are shown as unverified without a booking link. No guest ratings, prices or availability are stored or invented. Photos are only shown when a Wikidata/Commons association matched the property name; otherwise a designed placeholder appears.

## Photography & licensing

Destination photographs live in `data/destination-images.json`, grouped per destination, with the image URL, thumbnail, original source URL, photographer, licence, attribution and verification status for every image. `data/placeImages.js` is the central lookup map (`window.MIBL_PLACE_IMAGES`, plus by-id and by-state indexes) used by state/UT cards, map popups and as a last-resort image source. Every destination in the database (111) has at least one verified photograph, with 228 unique openly licensed images covering all 28 states and 8 Union Territories.

How images are accepted:

1. **Research via permitted sources.** Google Images is only a discovery tool and is never scraped or hotlinked. Images are sourced from Wikimedia Commons (and existing curated records), with the original file page recorded as the source URL.
2. **Reuse-friendly licences only.** Public domain, CC0, CC BY and CC BY-SA. Non-commercial, no-derivatives, fair-use and all-rights-reserved files are rejected.
3. **Destination match required.** The Commons file title/description must contain the destination name (or its distinctive token), so a generic Indian landscape is never attached to a specific place.
4. **No duplicates.** One photograph is assigned to at most one destination.
5. **Tested before publishing.** Every URL is fetched successfully before being marked `verified: true`. Anything that fails stays out of the gallery and is reported in Photo Credits as pending.

The UI shows a loading indicator, lazy-loads images (`loading="lazy"`, `decoding="async"`), fades them in when loaded, falls back to gradient initials with a retry button when an image fails, and displays attribution below photographs, in map popups and in the full-screen viewer. Destination galleries support previous/next buttons, thumbnail selection, keyboard arrow keys and touch swipe.

## Structure

```
index.html            App shell (sidebar, topbar, router outlet)
states.html …         Entry-point redirects to app sections
css/style.css         Design system (brief palette) + responsive + dark + print
js/app.js             Router, all views, storage actions, search, planner, journal
js/data-loader.js     Loads data/*.json with embedded fallback (file:// safe)
js/data-embedded.js   Embedded copy of the JSON datasets
js/storage.js         localStorage store (mibl_v1), default collections
js/map.js             Leaflet map wrapper (state boundaries, markers, filters, panels)
js/india-states.js    Embedded copy of the simplified state/UT boundaries
data/placeImages.js   Central destination image map (by id and by state/UT)
assets/india-states.geojson  Simplified Natural Earth state/UT boundaries (public domain)
data/*.json           states, union-territories, destinations, food, culture,
                      festivals, crafts, heritage, wildlife, unesco, railways,
                      road-trips, experiences, images
```

## Extending the database

Add records to the JSON files in `data/` (schema examples are in each file). The app prefers live JSON on a server and falls back to `js/data-embedded.js` otherwise — regenerate the embedded copy when you edit JSON for file:// use. Keep `verified: true` only for facts checked against a reliable source, and always include a `sourceUrl` where available. For photos, add an `images.json` record with `imageUrl`, `thumbnailUrl`, `photographer`, `license`, `attribution`, `sourceUrl` and `permissionVerified: true` only after checking the licence.
