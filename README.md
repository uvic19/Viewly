# Viewly

Viewly is a social streaming discovery and collaborative watchlist platform. Built with React 19, Supabase, and the TMDB API, it enables groups to discover titles across streaming platforms, sync watchlists in real time via WebSocket-powered Rooms, and vote collaboratively on what to watch next.

Live App: [viewly.kridleapps.dev](https://viewly.kridleapps.dev)

## Core Features

- **Collaborative Watch Rooms:** Real-time, WebSocket-synced rooms powered by Supabase Realtime where groups build shared watchlists, track title states (`Want to Watch`, `Watching`, `Watched`), and vote on what to watch together.
- **Cross-Platform Discovery (TMDB):** Search and explore movies, TV shows, and cast/crew profiles powered by the TMDB API, complete with streaming availability modals and custom discovery tools (`MoodRoulette`, `MovieRoulette`, `JudgeByPara`).
- **Personal Library & Lists:** Authenticated user libraries and custom lists backed by Supabase PostgreSQL and Auth.
- **Embedded Content Studio:** Integrated Sanity CMS (`/studio`) for curated editorial collections and featured catalog management.
- **PWA & Android Packaging:** Offline-capable Progressive Web App (`vite-plugin-pwa`) with Capacitor Android support (`@capacitor/android`).

## Tech Stack

- **Frontend:** React 19, Vite 7, React Router 7, Tailwind CSS v4, Lucide React
- **Backend & Realtime:** Supabase (PostgreSQL, Authentication, Realtime WebSockets)
- **External APIs & CMS:** TMDB API, Sanity CMS (`@sanity/client`, `sanity`)
- **Mobile & Deployment:** Vite PWA, Capacitor (Android), Netlify

## Repository Structure

```text
Viewly/
├── android/             # Capacitor Android project
├── public/              # Static assets, PWA icons, and Netlify _redirects
├── src/
│   ├── components/      # Layout, movie detail, and interactive discovery modals
│   ├── context/         # AuthContext and ModalContext providers
│   ├── lib/             # Supabase, TMDB, and Sanity client integrations
│   ├── pages/           # Home, Explore, Search, Rooms, Library, Profile, Studio
│   └── sanity/          # Sanity schema definitions
├── capacitor.config.json
└── vite.config.js
```

## Getting Started

### Prerequisites

- Node.js v18 or higher
- A Supabase project (URL and anon key)
- A TMDB API key
- A Sanity project ID (optional, for `/studio` CMS routes)

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/uvic19/Viewly.git
   cd Viewly
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   Create a `.env.local` file in the project root with your Supabase, TMDB, and Sanity credentials.

4. **Run locally or build:**
   ```bash
   npm run dev      # Start Vite development server
   npm run lint     # Run ESLint checks
   npm run build    # Build production bundle
   ```

## License

This project is open-source and available under the MIT License.
