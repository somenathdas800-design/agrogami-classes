# Cloudflare Deployment Guide — Time Tale Learning × Agragami Classes

This repository is ready to deploy on **Cloudflare Pages** or **Cloudflare Workers Static Assets** (`wrangler.toml` and `_headers` are included).

## Option 1 — Cloudflare Dashboard (GitHub Auto-Deploy, No CLI Needed)
1. Open [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → **Create**.
2. Choose **Pages** → **Connect to Git**.
3. Select repository **`somenathdas800-design/agrogami-classes`** (branch: `main`).
4. Build settings:
   - **Framework preset:** `None`
   - **Build command:** *(leave empty)*
   - **Build output directory:** `.` (or `/` root)
5. Click **Save and Deploy**.
6. Once live, open **Custom domains** → add **`timetalelearning.in`** (and `www.timetalelearning.in`) when purchased.

## Option 2 — Direct CLI Deploy (`wrangler`)
```bash
npx wrangler login
npx wrangler deploy
```

## Notes
- Only the public Supabase publishable key is stored in `assets/config.js` (RLS protects all database tables).
- Free tier includes HTTPS/SSL, global CDN, and unlimited static requests.
