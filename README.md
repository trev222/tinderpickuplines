# Pickup Line Lab

Pickup Line Lab is a static, context-aware collection of 100 pickup lines with tone ratings, suggested follow-ups, practical guides, and an annotated dating-resource directory. It uses plain HTML, CSS, and JavaScript and is designed for GitHub Pages.

The public brand is a Swiperino project and remains distinct from Tinder and every other dating platform; it does not imitate or claim affiliation with them.

## Run it locally

Requirements: Node.js 20 or newer and Python 3 for the optional local preview server.

```bash
npm run build
npm run check
npm run serve
```

Then open `http://localhost:4173/`. The generated site is written to `_site/` and is not committed.

Run `npm run check -- --external` when you want to verify the outbound resource links as well as the local site.

## Project structure

- `data/lines.json` — the reviewed line library and editorial metadata
- `data/guides.json` — three original long-form guides
- `data/resources.json` — annotated external resources
- `src/site.css` — responsive visual system
- `src/site.js` — filtering, randomizer, copy, share, and device-local saves
- `scripts/build.mjs` — static page generator
- `scripts/validate.mjs` — content, metadata, links, and build checks
- `site.config.json` — canonical URL and site-wide information
- `.github/workflows/pages.yml` — GitHub Pages build and deployment

All pickup-line text is rendered into generated HTML. JavaScript enhances the experience but is not required for search engines or visitors to read the collection.

## Editing content

Each pickup line needs a unique ID, one category, at least one situation, boldness and cringe ratings from 1–5, an editorial note, and a connected follow-up. Run `npm test` after any edit.

Do not paste complete lists or editorial text from another publication. Research can inform themes and reveal overused classics, but additions should be independently written, checked for duplicates, and reviewed against `editorial-policy/`.

## Deploying with GitHub Pages

The included workflow builds, validates, uploads, and deploys `_site/` whenever `main` is pushed.

In the repository settings:

1. Open **Settings → Pages**.
2. Under **Build and deployment**, select **GitHub Actions** as the source.
3. Push to `main` or run the workflow manually.
4. After the first successful deployment, enable **Enforce HTTPS**.

The canonical URL is `https://www.tinderpickuplines.com/`.

## Connecting the purchased domain

The repository is configured to serve `www.tinderpickuplines.com` through GitHub Pages. If the domain changes later:

1. Change `baseUrl` in `site.config.json` to the final HTTPS origin, without a trailing slash.
2. Configure the appropriate apex and/or `www` DNS records with the domain provider.
3. Add and verify the custom domain in GitHub Pages settings. The Actions-based deployment does not require a repository `CNAME` file.
4. Rebuild and confirm canonical, sitemap, Open Graph, and issue-template URLs use the intended domain.
5. Enable **Enforce HTTPS** once GitHub provisions the certificate.

GitHub recommends verifying the domain before attaching it to a Pages repository. Keeping both the apex and `www` records configured allows one to redirect consistently to the other.

## Privacy and storage

Saved lines use browser local storage under `pickup-line-lab:saved:v1`. The site includes no accounts, advertising pixels, or analytics in this release. Submissions use public GitHub issues, so contributors are warned not to share personal information.

## Release checklist

- Run `npm test`.
- Run `npm run check -- --external` when outbound links have changed.
- Preview the homepage, library, one category, one guide, resources, privacy, and 404 pages at desktop and mobile widths.
- Test randomize, filter, copy, share fallback, save/unsave, mobile navigation, keyboard focus, and reduced motion.
- Confirm the configured canonical origin and social preview image.
- Validate representative structured data and submit `sitemap.xml` in Google Search Console after launch.
