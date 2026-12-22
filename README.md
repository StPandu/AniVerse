# AniVerse

A full-stack anime discovery and tracking app with **AniVerse Universe**, an interactive map showing how the seasons, films and spin-offs in a franchise connect.

![React](https://img.shields.io/badge/React-19-61dafb) ![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6) ![Express](https://img.shields.io/badge/Express-5-000000) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Prisma_6-336791)

## Screenshots

### Home
![Home page with trending and top rated carousels](<img width="1845" height="945" alt="Screenshot 2026-12-22 024420" src="https://github.com/user-attachments/assets/8f5ab752-31ad-44e6-8d8f-3bce56d9fc89" />
<img width="1853" height="949" alt="Screenshot 2026-12-22 024338" src="https://github.com/user-attachments/assets/c43225cd-efda-4083-a38c-63946a32dd78" />)

### AniVerse Universe

![Franchise map for Attack on Titan](<img width="1848" height="945" alt="universe" src="https://github.com/user-attachments/assets/7856846c-0502-4785-b4e8-5bf9ba2913d0" />)

### Catalogue search
![Anime catalogue showing search results](<img width="1845" height="945" alt="Screenshot 2026-12-22 024420" src="https://github.com/user-attachments/assets/23ac7e06-f653-4017-9ad6-967f552d2f52" />)



## Features

- **Discover:** featured anime, curated carousels, genre browsing and a "Surprise me" pick
- **Catalogue:** title search, filters and sorting, with filter state kept in the URL
- **My List:** five watch statuses, episode progress, ratings, dates and private notes
- **Reviews and favourites:** one editable review per user per anime, kept separate from MyAnimeList scores
- **Profile:** statistics calculated from your own database records
- **AniVerse Universe:** zoomable franchise maps with release, chronological and recommended viewing orders, plus a list view on mobile
- **Accounts:** registration, email verification, login and password reset
- **UI:** dark and light themes with a circular wipe transition, responsive layout, reduced-motion support

## Tech stack

| Layer | Tools |
|---|---|
| Front end | React, TypeScript, Vite, Tailwind CSS, TanStack Query, React Router, Framer Motion, React Flow |
| Back end | Node.js, Express, TypeScript, Zod |
| Database | PostgreSQL, Prisma |
| Data | [MyAnimeList API v2](https://myanimelist.net/apiconfig/references/api/v2) |

## Getting started

**You need:** Node.js 20+ and a PostgreSQL database (local, or hosted such as [Neon](https://neon.tech)).

```bash
git clone https://github.com/YOUR_USERNAME/aniverse.git
cd aniverse
npm install
cp .env.example server/.env          # Windows: copy .env.example server\.env
```

Set `DATABASE_URL` in `server/.env`, then run:

```bash
npm run prisma:generate -w server    # builds the database client
npm run prisma:deploy -w server      # creates the tables
npm run db:seed                      # loads the franchise data
npm run dev
```

Open <http://localhost:5173>. The API runs on port 4000.

### MyAnimeList Client ID

1. Sign in at [myanimelist.net/apiconfig](https://myanimelist.net/apiconfig) and create an app.
2. Add the Client ID to `server/.env` as `MAL_CLIENT_ID=...`.
3. Restart the dev server.

Without a Client ID the app runs on a small offline sample (no scores or artwork) and says so in a banner.

### Email

With `SMTP_HOST` empty in development, verification and password reset links are printed in the server terminal.

## Project structure

```
client/                 React app
  src/pages/            one file per route
  src/components/       shared UI and animations
  src/context/          auth, theme, notifications
server/
  src/routes/           API endpoints and validation
  src/middleware/       sessions and CSRF
  src/mal/              MyAnimeList client, caching, fallback
  src/franchises/       curated franchise data
  prisma/               schema, migrations, seed
```

## Design decisions

**The browser never calls MyAnimeList directly.** The server proxies requests, so the Client ID stays private and responses can be cached and throttled.

**API limitations are handled openly.** MyAnimeList search has no genre, year or type filters, so the server filters the page of results it fetched, and the UI tells the user.

**Franchise data is curated by hand.** MyAnimeList lists related titles but no viewing orders. Orders and relationships live in `server/src/franchises/data.ts`; the "recommended" order is editorial. Current franchises: Naruto, Attack on Titan and Fullmetal Alchemist.

**Derived data is labelled.** "Hidden gems" (score of 8 or higher, popularity rank above 500) is calculated by AniVerse, not supplied by MyAnimeList.

## Security

- Passwords hashed with Argon2id
- Server-side sessions in HTTP-only, SameSite cookies; only a hash of the session token is stored
- CSRF token required on authenticated writes, plus a CORS allow-list
- Rate limiting on authentication endpoints
- Single-use, expiring tokens for email verification and password reset
- Every private query is scoped to the logged-in user
- Zod input validation, Prisma parameterised queries and Helmet security headers

## Testing

```bash
npm test -w server
```

Unit tests cover validation, episode progress limits, token handling, MyAnimeList data mapping and franchise data integrity. Manual test steps are in [TESTING.md](TESTING.md).

## Deployment

1. **Database:** provision PostgreSQL and set `DATABASE_URL`.
2. **Server:** `npm ci`, `npm run prisma:generate -w server`, `npm run build -w server`, `npm run prisma:deploy -w server`, `npm run db:seed`, then `npm start -w server`. Set `NODE_ENV=production`, `CLIENT_ORIGIN`, `MAL_CLIENT_ID` and the SMTP variables.
3. **Client:** `npm run build -w client`, publish `client/dist`, forward `/api/*` to the server, and add a fallback to `index.html`. Serve both over HTTPS.

## Roadmap

- API integration and end-to-end tests
- A real notification system (the bell is currently a placeholder)
- Optional MyAnimeList account linking
- More franchises

## Credits

Anime data from [MyAnimeList](https://myanimelist.net). AniVerse is not affiliated with or endorsed by MyAnimeList.
