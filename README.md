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
pnpm inventory
pnpm build
```

`pnpm inventory` writes route, link, and image inventories to `reports/`. With the development server running, `pnpm audit:site` crawls the rendered routes and validates page metadata, canonical URLs, headings, image alt attributes, links, and JSON-LD.

## CTA analytics

The [Website_V1 event sheet](https://docs.google.com/spreadsheets/d/1pLWl9QS4LXcpAz7qcVgSt9PpUArUHiUu8c2m_0z47SA/edit?gid=1456516876) documents priority CTA placements covering purchases, enquiries, calls, WhatsApp, app downloads, discount submissions and article-opening clicks. Shared Firebase project settings stay in `src/data/firebase.ts`. Only the web app ID and Analytics measurement ID come from environment variables. The modular Firebase Analytics SDK initializes in the browser and sends the CTA events with `logEvent`. Custom parameters are limited to `page` and `section`, with `coupon_code` added only to `apply_discount_click` and `blog_name` added only to `blog_click`. Other form answers, order IDs and customer information are excluded.

`apply_discount_click` fires when a visitor submits a correctly formatted code using Apply or Enter in the store's discount box. It records an attempt, before Shopify checks whether the code is valid. The code is trimmed and uppercased, with the same 50-character limit and letters/digits/dashes/underscores accepted by the store. Empty or malformed entries, Remove, and codes restored automatically from a link or session do not send this event.

Both live Get App buttons use `get_app_click`: About Us (`page: about`, `section: closing`) and the App page's OneLink download link (`page: app`, `section: download`). This replaces the former `get_ios_app_click` name. The separate Download App hero button keeps `download_app_click`. The blog listing's Configure your kit button uses `configure_your_kit_click` with `page: blog` and `section: bottom_banner`.

`blog_click` records clicks on the featured story (`page: blog`, `section: featured_article`), article cards (`page: blog`, `section: article_grid`) and related stories (`page: blog_article`, `section: related_articles`). Each sends the clicked article's displayed title as `blog_name`, with whitespace normalized and a 100-character maximum following [GA4 collection limits](https://support.google.com/analytics/answer/9267744). The event is emitted on an article-opening click, including middle-click, rather than on display or scrolling.

On Contact, Discuss a partnership uses `discuss_a_partnership_click` in `partnership_card`. The phone and email links in the Contact details card above the bottom banner use `call_us_click` and `email_us_click`, both in `contact_details_card`. These events carry `page: contact` and their section.

The seven bottom-banner purchase/contact placements use `section: banner_bottom` to match the event sheet. The About Us Get App button retains `closing`, and the blog Configure your kit button retains `bottom_banner`, as specified in their individual sheet rows. Shared header/footer events send the current page name; shared footer button names follow the rendered footer variant.

Set these two public variables in `.env.local` for local development, and in the hosting build environment for dev or production. On the existing Node dev deployment, the build file is `/srv/eyeagle/current/.env.production.local`:

| Variable | Dev (`shop-dev.eyeagle.ai`) | Production (`eyeagle.ai`) |
| --- | --- | --- |
| `PUBLIC_FIREBASE_APP_ID` | `1:654054879812:web:3dc1232ab51f7b5440c211` | `1:654054879812:web:ad2020c8e03c631e40c211` |
| `PUBLIC_FIREBASE_MEASUREMENT_ID` | `G-375DW75E9J` | `G-9PV2HBM7X8` |

Keep each app ID paired with its measurement ID: Firebase can resolve the stream from the app ID. Astro embeds these public values at build time, so rebuild/redeploy after changing them ([Astro environment variable guide](https://docs.astro.build/en/guides/environment-variables/)). Restart `pnpm dev` after local changes. If either value is missing, Analytics stays disabled and the website continues working; there is no default production stream. `.env.example` lists the required names, and local environment files are ignored by Git.

`MainLayout` sets the page name, and `src/scripts/analytics.ts` installs one delegated click listener and initializes Firebase Analytics. `src/utils/firebase-analytics.ts` loads the SDK once, checks browser support, and queues clicks while it loads. It never initializes Analytics during Astro SSR, and failures do not interrupt the visitor's action. The previous Google tag and Partytown integration have been removed so there is one Analytics initializer.

Mark a `ButtonLink` with `analyticsEvent` and `analyticsSection`, or a plain link/button with `data-analytics-event` and `data-analytics-section`. The discount form carries these attributes on the form so its delegated submit listener covers Apply and Enter without duplicate click events. Desktop and mobile copies use the same event name. The event allowlist and page mapping live in `src/utils/analytics.ts`.

In the GA4 property linked to this Firebase project, register `page`, `section`, `coupon_code` and `blog_name` as **event-scoped custom dimensions** to use them in reports ([Google setup guide](https://developers.google.com/analytics/devguides/collection/ga4/event-parameters)). Check the event names and parameters with Firebase/GA4 DebugView before release.

## Shopify checkout

Set `PUBLIC_SHOPIFY_DEVICE_CHECKOUT_URL` in the build environment to point the device checkout at another Shopify store. On the SSH server, put it in `/srv/eyeagle/current/.env.production.local` and rebuild.

```dotenv
PUBLIC_SHOPIFY_DEVICE_CHECKOUT_URL=https://eyeagle-dev.myshopify.com/cart/46494059823311:1
```

Use an HTTPS cart permalink for one bundle, in the form `https://<shop-domain>/cart/<variant-id>:1`. The base URL sets the Shopify domain for checkout and discount lookups. Configure the remaining variants on that same domain. A test store can check out the combinations it has configured. The site displays the prices and marks checkout unavailable for combinations without a configured variant.

The production bundles include one Alert Unit per selected bathroom and, optionally, protection kits. `/store` adds one kit per bathroom, so it links to the 1 Alert Unit + 1 kit and 2 Alert Units + 2 kits variants; the two mixed variants below aren’t offered on the page. These are the production checkout URLs and the defaults used when the production build leaves them unset.

```dotenv
PUBLIC_SHOPIFY_DEVICE_CHECKOUT_URL=https://shop.eyeagle.ai/cart/50815924895937:1
PUBLIC_SHOPIFY_DEVICE_2_AU_CHECKOUT_URL=https://shop.eyeagle.ai/cart/51660900139201:1
PUBLIC_SHOPIFY_PROTECTION_BUNDLE_CHECKOUT_URL=https://shop.eyeagle.ai/cart/51660901712065:1
PUBLIC_SHOPIFY_PROTECTION_1_AU_2_KITS_CHECKOUT_URL=https://shop.eyeagle.ai/cart/51660901744833:1
PUBLIC_SHOPIFY_PROTECTION_2_AU_1_KIT_CHECKOUT_URL=https://shop.eyeagle.ai/cart/51660901777601:1
PUBLIC_SHOPIFY_PROTECTION_2_AU_2_KITS_CHECKOUT_URL=https://shop.eyeagle.ai/cart/51660901810369:1
```

Update `PUBLIC_SHOPIFY_PROTECTION_BUNDLE_CHECKOUT_URL` to the new one-Alert-Unit, one-kit variant for the production release. The app also maps the previous production kit variant `51060780925121` to its replacement. Rebuild after changing these public variables.

## Runtime configuration

The join flow and optional Shopify integration use deployment environment variables. Never commit their values.

- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `SMTP_TO`
- `USE_SHOPIFY_JOIN`
- `SHOPIFY_STORE_DOMAIN`, `SHOPIFY_ADMIN_ACCESS_TOKEN`, `SHOPIFY_API_VERSION`

SMTP credentials use private server-only variable names and must never use Astro's `PUBLIC_` prefix.

## Deployment

`pnpm build` produces the Netlify server bundle and static assets in `dist/`. This repository does not contain a `netlify.toml`; build and environment settings are managed outside the repository.

<!-- Documentation refresh: 2026-10-05. -->
