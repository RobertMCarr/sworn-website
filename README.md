# iamsworn.app

The website for [Sworn](https://iamsworn.app), the habit app where friends have your back: a
landing page, Terms of Use and Privacy Policy. Plain static files, no build step.
`.github/workflows/pages.yml` publishes `site/` to GitHub Pages whenever it changes on `main`.

| Path | What |
| --- | --- |
| `site/index.html` | Landing page |
| `site/terms/index.html` | Terms of Use (`/terms`) |
| `site/privacy/index.html` | Privacy Policy (`/privacy`) |
| `site/404.html` | Not-found page, and the landing page for invite links (`/join/…`, `/watch/…`, `/r/…`) opened without the app |
| `site/.well-known/` | Lets iOS and Android open invite links in the app. Keep `upload-pages-artifact` at v3: later versions drop dot folders |
| `site/prices.json` | Sworn Plus prices per country, from App Store Connect |
| `site/assets/pricing.js` | Swaps the UK prices for the visitor's country (preview with `?country=US`) |
| `site/assets/interest.js` | The iPhone and Android "get notified" form (used when the waiting-list switch is off) |
| `site/assets/waitlist.js` | The "Join the waiting list" forms (switch on) |
| `site/assets/` | Screenshots, store badges, icons, share image (`og.jpg`, 1200×630) |

The Terms and Privacy Policy describe how the app behaves. Keep them in step with it.

## One-time setup

1. Repository Settings → Pages → Build and deployment → Source: **GitHub Actions**.
2. Run the **Website** workflow (Actions → Website → Run workflow), or push a change under `site/`.
3. Custom domain: Settings → Pages → Custom domain → `iamsworn.app`, then at your DNS provider add
   `A` records for `@` → `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   (and `AAAA` → `2606:50c0:8000::153`, `…8001::153`, `…8002::153`, `…8003::153`) plus a `CNAME`
   `www` → `robertmcarr.github.io`. Tick **Enforce HTTPS** once the certificate is issued.
   Verify the domain under your account's Settings → Pages first so nobody else can claim it.

Until the custom domain is set, the site lives at `https://robertmcarr.github.io/sworn-website/`.
Every link and asset is relative, so it works there too (only the 404 page's "Back" link assumes
the root).

## Waiting-list switch

`<html ... class="waitlist">` in `site/index.html` shows the temporary pre-launch page: email boxes
with a "Join the waiting list" button at the top and bottom, a launch date, "when it launches" wording, and pricing and the account
questions below the sign-up. Delete `class="waitlist"` to get the original page back. To preview
either without editing, add `?waitlist=on` or `?waitlist=off`.

- Temporary copy is marked `wl-only`; the original it replaces is marked `live-only`.
- The launch month is in the hero. If it slips, change the line to "Launching soon".
- When it's no longer needed, remove the `wl-only` elements, `waitlist.js`, the switch script and
  styles, and the move script at the end of the page, then unwrap the `live-only` spans.

## Before launch

- Android: until the Google Play listing is live, the Play badges are "Android: get notified"
  buttons that open an email form (`site/assets/interest.js`). It posts to a Supabase function
  that emails the support mailbox. At launch, restore the badges (`site/assets/google-play-badge.png`
  linking to `https://play.google.com/store/apps/details?id=com.iamsworn.app`), remove the form and
  script, and take "Android waiting list" out of the Privacy Policy once the list is emailed and
  deleted.
- Privacy Policy placeholders: `[ICO registration number]` and `[email provider]`.

## Updating prices

`site/prices.json` is written by `scripts/store-prices` in the (private) app repository, which
reads every country's price from App Store Connect. With this repository cloned next to it, the
script writes here by default:

```bash
node scripts/store-prices/store-prices.mjs
```

Then commit `site/prices.json` here and the workflow republishes the site.

## Preview locally

```bash
python3 -m http.server 8080 -d site
```
