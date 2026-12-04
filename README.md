# EyEagle website

The public EyEagle website is an Astro application rendered with the Netlify adapter. It uses Tailwind CSS through Vite, Astro content collections for articles, and pnpm for dependency management.

## Requirements

- Node.js 24.12 or newer in the 24.x line (`.node-version` pins the tested release)
- pnpm 11.15 or newer in the 11.x line

## Local development

```sh
pnpm install --frozen-lockfile
pnpm dev
```

The local server is available at `http://localhost:4321` by default.

## Validation

```sh
pnpm check
pnpm lint
pnpm test:analytics
pnpm inventory
pnpm build
```

`pnpm inventory` writes route, link, and image inventories to `reports/`. With the development server running, `pnpm audit:site` crawls the rendered routes and validates page metadata, canonical URLs, headings, image alt attributes, links, and JSON-LD.

## CTA analytics

The [Website_V1 event sheet](https://docs.google.com/spreadsheets/d/1pLWl9QS4LXcpAz7qcVgSt9PpUArUHiUu8c2m_0z47SA/edit?gid=1456516876) defines 23 priority CTA placements covering purchases, enquiries, calls, WhatsApp and app downloads. Shared Firebase project settings stay in `src/data/firebase.ts`. Only the web app ID and Analytics measurement ID come from environment variables. The modular Firebase Analytics SDK initializes in the browser and sends the CTA events with `logEvent`. Custom parameters are limited to `page` and `section`; no form answers, discount codes, order IDs or customer information are included in these custom parameters.

Set these two public variables in `.env.local` for local development, and in the appropriate Netlify deployment environment for staging or production:

| Variable | Staging (`shop-dev.eyeagle.ai`) | Production (`eyeagle.ai`) |
| --- | --- | --- |
| `PUBLIC_FIREBASE_APP_ID` | `1:654054879812:web:8182098d8a9c1d9240c211` | `1:654054879812:web:3dc1232ab51f7b5440c211` |
| `PUBLIC_FIREBASE_MEASUREMENT_ID` | `G-2961RM4Q3P` | `G-375DW75E9J` |

Keep each app ID paired with its measurement ID: Firebase can resolve the stream from the app ID. Astro embeds these public values at build time, so rebuild/redeploy after changing them ([Astro environment variable guide](https://docs.astro.build/en/guides/environment-variables/)). Restart `pnpm dev` after local changes. If either value is missing, Analytics stays disabled and the website continues working; there is no default production stream. `.env.example` lists the required names, and local environment files are ignored by Git.

`MainLayout` sets the page name, and `src/scripts/analytics.ts` installs one delegated click listener and initializes Firebase Analytics. `src/utils/firebase-analytics.ts` loads the SDK once, checks browser support, and queues clicks while it loads. It never initializes Analytics during Astro SSR, and failures do not interrupt the visitor's action. The previous Google tag and Partytown integration have been removed so there is one Analytics initializer.

Mark a `ButtonLink` with `analyticsEvent` and `analyticsSection`, or a plain link/button with `data-analytics-event` and `data-analytics-section`. Desktop and mobile copies use the same event name. The event allowlist and page mapping live in `src/utils/analytics.ts`.

In the GA4 property linked to this Firebase project, register `page` and `section` as **event-scoped custom dimensions** to use them in reports ([Google setup guide](https://developers.google.com/analytics/devguides/collection/ga4/event-parameters)). Check the event names and parameters with Firebase/GA4 DebugView before release. `pnpm test:analytics` verifies event payloads, SDK initialization and queuing, unsupported browsers, nested clicks, mobile/desktop consistency, and validation-blocked submit clicks without sending test events to Firebase or Google.

## Runtime configuration

The join flow and optional Shopify integration use deployment environment variables. Never commit their values.

- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `SMTP_TO`
- `USE_SHOPIFY_JOIN`
- `SHOPIFY_STORE_DOMAIN`, `SHOPIFY_ADMIN_ACCESS_TOKEN`, `SHOPIFY_API_VERSION`

SMTP credentials use private server-only variable names and must never use Astro's `PUBLIC_` prefix.

## Deployment

`pnpm build` produces the Netlify server bundle and static assets in `dist/`. This repository does not contain a `netlify.toml`; build and environment settings are managed outside the repository.

<!-- Documentation refresh: 2026-10-05. -->
