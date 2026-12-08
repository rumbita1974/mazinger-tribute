# Mazinger Generation · Generación Mazinger

A bilingual (EN/ES) fan tribute to Go Nagai, Mazinger Z, Great Mazinger and the 70s super robots, made for the Gen-X kids who watched them, especially in Venezuela.

## Structure

| Path | What it is |
|---|---|
| `index.html` | Home page: hero, memories, the Mecha Oracle (AI chat), timeline |
| `go-nagai.html` | Go Nagai: biography and works |
| `mazinger.html` | Mazinger Z and Great Mazinger |
| `robots.html` | Robot hangar: Grendizer, Jeeg, Gaiking, Gakeen, Starzinger, Dai Apolon and the Festival de los Robots |
| `collection.html` | Personal collection gallery, with a lightbox and an old-TV mode |
| `guestbook.html` | Virtual guestbook |
| `api/ask.js` | Serverless function: Groq plus Wikipedia grounding |
| `api/guestbook.js` | Serverless function: guestbook stored in Upstash Redis |
| `assets/` | CSS, JS and images |

There is no build step. It is plain HTML, CSS and JS plus two Vercel functions.

## Environment variables (set in Vercel, never committed)

| Variable | Purpose |
|---|---|
| `GROQ_API_KEY` | The Mecha Oracle |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Guestbook storage. These are created automatically when you connect Upstash for Redis from Vercel → Storage. `UPSTASH_REDIS_REST_URL`/`_TOKEN` also work. |

If a variable is missing, its feature shows a friendly "coming soon" message instead of breaking.

## Local development

`npx vercel dev` serves the pages and runs the API. Put your keys in a `.env.local` file; it is gitignored.

## Credits

This is a non-profit fan tribute. All characters and names belong to their owners (Go Nagai / Dynamic Planning, Toei Animation and others). The photos are from the author's private collection.
