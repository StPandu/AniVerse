# 🌌 AniVerse

A full-stack anime discovery and tracking web application developed using **React, TypeScript, Node.js and PostgreSQL**.

AniVerse allows users to discover anime, track their watching progress, write reviews and explore how different seasons, movies and spin-offs connect through **AniVerse Universe**, an interactive franchise map.

## 🎮 Access the Application

AniVerse is a web application that can be run locally.

Follow the setup instructions below to install and run the project on your machine.

## ✨ Features

- 🔍 **Anime Discovery** – Explore featured anime, curated collections, genres and random anime recommendations.
- 📚 **Anime Catalogue** – Search, filter and sort anime titles.
- 📺 **Watchlist Tracking** – Track anime using five watch statuses, update episode progress and add ratings, dates and private notes.
- ⭐ **Reviews & Favourites** – Write and edit personal anime reviews and save favourite titles.
- 👤 **User Profiles** – View personal statistics based on your anime activity and database records.
- 🌌 **AniVerse Universe** – Explore interactive franchise maps showing connections between seasons, movies and spin-offs, with release, chronological and recommended viewing orders.
- 🔐 **User Accounts** – Register, verify email addresses, log in and reset passwords.
- 🎨 **Modern UI** – Responsive interface with dark and light themes, animated transitions and reduced-motion support.

## 🛠️ Technologies

| Technology | Purpose |
|---|---|
| React 19 | Front-end user interface |
| TypeScript | Type-safe application development |
| Vite | Development server and build tool |
| Tailwind CSS | Styling and responsive design |
| Node.js & Express 5 | Back-end API and server |
| PostgreSQL | Database management |
| Prisma 6 | Database ORM and migrations |
| TanStack Query | Server-state management |
| React Router | Client-side navigation |
| Framer Motion | Animations and transitions |
| React Flow | Interactive franchise maps |
| MyAnimeList API v2 | Anime information and data |

## ⚙️ Running the Project

To install and run AniVerse locally:

**Requirements:**
- Node.js 20 or later
- PostgreSQL database (local or hosted, such as Neon)

1. Clone the repository:

   ```bash
   git clone https://github.com/StPandu/aniverse.git
   ```

2. Navigate into the project folder:

   ```bash
   cd aniverse
   ```

3. Install dependencies:

   ```bash
   npm install
   ```

4. Create the environment file:

   ```bash
   cp .env.example server/.env
   ```

   On Windows:

   ```cmd
   copy .env.example server\.env
   ```

5. Configure `DATABASE_URL` in `server/.env`.

6. Generate the Prisma client and create the database tables:

   ```bash
   npm run prisma:generate -w server
   npm run prisma:deploy -w server
   ```

7. Seed the database with franchise data:

   ```bash
   npm run db:seed
   ```

8. Start the development server:

   ```bash
   npm run dev
   ```

9. Open the application in your browser:

   **http://localhost:5173**

The API server runs on port 4000.

### 🔑 MyAnimeList API Setup

AniVerse uses the MyAnimeList API v2 to retrieve anime information.

1. Sign in at [MyAnimeList API Configuration](https://myanimelist.net/apiconfig).
2. Create a new application.
3. Copy your Client ID.
4. Add it to `server/.env`:

   ```env
   MAL_CLIENT_ID=your_client_id
   ```

5. Restart the development server.

Without an API Client ID, AniVerse runs using a small offline sample dataset without external scores or artwork. A banner informs users when this fallback is active.

### 📧 Email Configuration

During development, if `SMTP_HOST` is left empty, email verification and password reset links are printed in the server terminal instead of being sent by email.

## 🧩 Development

This project was developed as a full-stack web development project, using React, TypeScript, Node.js, Express and PostgreSQL.

It explores anime data integration, user authentication, database management, personal watchlist tracking and interactive data visualisation.

A key feature is **AniVerse Universe**, which provides an interactive way to understand how different entries in an anime franchise connect and in what order they can be watched.

Franchise relationships and recommended viewing orders are manually curated because MyAnimeList does not provide complete viewing-order information.

## 📸 Screenshots

Screenshots and previews of the application will be added here.

## 🧪 Testing

Run the server test suite using:

```bash
npm test -w server
```

Unit tests cover input validation, episode progress limits, authentication tokens, MyAnimeList data mapping and franchise data integrity.

Additional manual testing instructions are available in [TESTING.md](TESTING.md).

## 🔒 Security

AniVerse includes several security measures:

- Passwords hashed using Argon2id.
- Server-side sessions using HTTP-only, SameSite cookies.
- Session tokens stored as hashes.
- CSRF protection for authenticated write requests.
- Rate limiting on authentication endpoints.
- Single-use, expiring email verification and password reset tokens.
- User-specific database queries to protect private information.
- Zod input validation and Helmet security headers.

## 📦 Deployment

AniVerse can be deployed using a PostgreSQL database, a Node.js server and a static front-end hosting service.

The production setup requires:

- A configured PostgreSQL database.
- A deployed Express API server.
- A built React front end.
- HTTPS configuration and appropriate environment variables.

The front end and API should be configured to communicate through the production server.

## 🚀 Future Improvements

- API integration and end-to-end testing.
- A fully functional notification system.
- Optional MyAnimeList account linking.
- Additional anime franchises and viewing maps.

## 👨‍💻 Author

Made by Pandu :)

Anime data provided by [MyAnimeList](https://myanimelist.net).

AniVerse is an independent project and is not affiliated with or endorsed by MyAnimeList.

Thanks for checking out AniVerse!