# AI Product Photo Maker | AiToolsE

A focused, tool-first web application for turning raw product photos into clean, commercial studio, lifestyle, marble, or natural outdoor product photography while preserving the product's exact shape, proportions, label text, logo, and natural colour.

## Tech Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS
- **Serverless API:** Vercel Serverless Function (`api/generate.js`, plain ES Module JavaScript)
- **Image Model:** Cloudflare Workers AI (`@cf/black-forest-labs/flux-2-klein-4b`)

## Environment Variables

Copy `.env.example` to `.env` for local development or configure these variables in your Vercel Project Settings (**Settings -> Environment Variables**):

- `CLOUDFLARE_ACCOUNTS`: Optional multi-account round-robin list of `accountId:apiToken` pairs separated by commas, semicolons, spaces, or newlines. On each request, the server rotates the starting pair and falls back through the remaining pairs if an upstream request fails.
- `CLOUDFLARE_ACCOUNT_ID`: Fallback single Cloudflare Account ID (used when `CLOUDFLARE_ACCOUNTS` is empty).
- `CLOUDFLARE_API_TOKEN`: Fallback single Cloudflare API Token with Workers AI Run permissions (used when `CLOUDFLARE_ACCOUNTS` is empty).

Never expose Cloudflare tokens with a `VITE_` prefix or in client code. All generation calls go through `POST /api/generate`.

## Local Development

```bash
npm install
npm run dev
```

The local Express + Vite server runs on `http://localhost:3000` and routes `POST /api/generate` directly to `api/generate.js`.

## Deploying to Vercel

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. Import the repository into Vercel (Framework Preset: **Vite**, Build Command: `npm run build`, Output Directory: `dist`).
3. Add `CLOUDFLARE_ACCOUNTS` (or `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`) in Vercel Environment Variables.
4. Deploy. Vercel automatically serves the static Vite frontend from `dist/` and deploys `api/generate.js` as a serverless function at `/api/generate` with `maxDuration: 60`.
