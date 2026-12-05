# Thinlab website

Static marketing site for Thinlab / ChungaBox. Extracted from the
"Thinlab — Narrow the Digital Divide" artifact into a plain, deployable
static project — no build step, no dependencies.

## Structure

```
website/
├── index.html            # full semantic markup for all four sections
├── css/styles.css         # design tokens + layout, light & dark themes
├── js/app.js              # theme toggle, hash routing, mobile nav,
│                          # reveal-on-scroll, count-up stats, hero
│                          # tilt, console demo,
│                          # member form, leads panel
└── assets/
    ├── chungabox-hub.jpg
    ├── chungabox-laptop.jpg
    └── chungabox-angle.jpg
```

The site is a hash-routed single page: `#home`, `#chungabox`, `#why`,
`#contact`.

## Theme

Light is the default for every visitor, whatever their OS setting. The
sun/moon button in the header switches to dark, and the choice is
remembered in `localStorage` (`thinlab-theme`). An inline
script in `<head>` applies the stored choice before first paint, so there
is no flash.

## Logo

The header/footer brand mark is an inline SVG (blue gradient) in
`index.html`, defined once in the `<svg><defs>` block near the top of
`<body>` and referenced as `url(#tlmark)`. To use a supplied raster
logo instead, drop it in `assets/` and swap the `.brand-mark` span for
an `<img>`.

## Run locally

Any static file server works (needed so the browser can fetch `css/` and
`js/`; opening `index.html` via `file://` also works here since there are
no fetch calls, but a server matches production):

```bash
cd website
python3 -m http.server 8000
# open http://localhost:8000
```

## Deploy

### GitHub Pages (production)

Hosted on GitHub Pages via GitHub Actions. Every push to `main` triggers
`.github/workflows/deploy.yml` which deploys the site automatically.

Live at: `https://thinlab.ug/` (once DNS is configured)
Fallback: `https://muwanguzi.github.io/thinlab-site/`

Redeploy: just push to `main`.

```bash
git add -A && git commit -m "update site" && git push
```

### DNS — at the registrar (registry.co.ug)

Set these records in the registry.co.ug DNS panel for `thinlab.ug`:

| Type  | Name / Host | Value                      | TTL  |
|-------|-------------|----------------------------|------|
| A     | `@`         | `185.199.108.153`          | 3600 |
| A     | `@`         | `185.199.109.153`          | 3600 |
| A     | `@`         | `185.199.110.153`          | 3600 |
| A     | `@`         | `185.199.111.153`          | 3600 |
| CNAME | `www`       | `muwanguzi.github.io`      | 3600 |

Once DNS propagates, GitHub automatically provisions a TLS certificate.
Then enable HTTPS enforcement in the repo's Pages settings.

Verify with:

```bash
dig +short thinlab.ug
curl -sSI https://thinlab.ug/ | head -1
```

### Docker (legacy — Contabo server 31.187.74.14)

Docker deployment files (`Dockerfile`, `docker-compose.yml`, `Caddyfile`,
`nginx.conf`) are kept in the repo for reference. The Contabo server also
hosted `franjah.thinlab.ug` via the shared `edge` docker network.

## Notes

- The member form stores submissions in memory for the current visit
  only and shows a confirmation. Wire it to a real backend or form
  service before launch.
- Team leads panel: the "Team login" link prompts for a passcode
  (`thinlab2026` in `js/app.js`). Change or remove this before a public
  deploy.
