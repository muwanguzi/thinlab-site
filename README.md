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

Any static host works (Netlify, GitHub Pages, Cloudflare Pages, S3, nginx) —
no build step.

### Docker (Contabo server — 31.187.74.14)

Two containers via `docker-compose.yml`, files in `/opt/thinlab`:

- **web** — `Dockerfile` builds `nginx:alpine` serving these files with
  `nginx.conf` (hash-routing fallback, gzip, cache + security headers).
  Internal only (`expose: 80`).
- **caddy** — `caddy:2-alpine` reverse proxy on ports 80/443. Terminates
  TLS with automatic Let's Encrypt certs (see `Caddyfile`), proxies to
  `web`. Certs persist in the `caddy_data` volume.

Reachable now:

- `http://31.187.74.14/` — always (plain HTTP, no cert needed)
- `https://thinlab.ug/` — as soon as DNS points at the server (below)
- `www.thinlab.ug` → 301 to `https://thinlab.ug`

Redeploy after changing the site:

```bash
# from this directory, on your machine
rsync -az --delete -e ssh ./ root@31.187.74.14:/opt/thinlab/
ssh root@31.187.74.14 'cd /opt/thinlab && docker compose up -d --build --force-recreate'
```

`--force-recreate` matters: `Caddyfile` is bind-mounted as a **single file**,
and rsync replaces it atomically (new inode), so a running Caddy keeps reading
the old one — `caddy reload` and `restart` don't help, only recreating the
container re-attaches the mount.

Ops on the server: `docker compose ps`, `docker compose logs -f caddy`.

### Other apps behind this Caddy

The `caddy` service also joins an external docker network called `edge`
(`docker network create edge` once). Any other app whose container is on
`edge` can be published by adding a block to `Caddyfile` that
`reverse_proxy`es to it by container name.

- **`franjah.thinlab.ug`** → Franjah POS. Its stack lives in
  `/opt/franjah-pos` (separate compose project: `postgres` + `api` +
  `franjah-web`); `franjah-web` is on `edge`, and `Caddyfile` proxies
  `franjah.thinlab.ug` → `franjah-web:80`. Deploy/runbook for that app:
  `/opt/franjah-pos/deploy/thinlab/`.

### DNS — done at the registrar (registry.co.ug), not on the server

`thinlab.ug` must resolve to `31.187.74.14`. In the registry.co.ug panel
for the domain, using its DNS hosting, add:

| Type | Name / Host | Value          | TTL  |
|------|-------------|----------------|------|
| A    | `@`         | `31.187.74.14` | 3600 |
| A    | `www`       | `31.187.74.14` | 3600 |

(If the panel wants a full name instead of `@`, use `thinlab.ug`.)

Once `dig thinlab.ug` returns `31.187.74.14`, Caddy issues the TLS cert
automatically within ~1 minute — nothing more to do on the server. Check
with:

```bash
dig +short thinlab.ug
curl -sSI https://thinlab.ug/ | head -1
```

## Notes

- The member form stores submissions in memory for the current visit
  only and shows a confirmation. Wire it to a real backend or form
  service before launch.
- Team leads panel: the "Team login" link prompts for a passcode
  (`thinlab2026` in `js/app.js`). Change or remove this before a public
  deploy.
