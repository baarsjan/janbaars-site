# janbaars.com

Statische site, zonder framework of buildstap. Hij draait direct op GitHub Pages.

```
index.html          de pagina
404.html            pagina voor onbekende adressen
assets/css/         style.css (kleuren en filter bovenaan in :root)
assets/js/          main.js (menu op mobiel, animatie alleen in beeld)
assets/img/         foto's, favicon, og.jpg (preview bij delen)
assets/fonts/       Manrope + DM Mono, lokaal (geen Google Fonts, dus AVG-proof)
tools/lofi.py       zet foto's om naar 640 px, ~30 KB, zonder EXIF/GPS
CNAME               janbaars.com voor GitHub Pages
```

## Lokaal bekijken

```
cd janbaars-site
python3 -m http.server 8000
```
Open daarna http://localhost:8000.

## Foto's vervangen

De site blurt de foto's en legt er bewegende korrel overheen. Scherpte maakt dus niet uit.

```
pip install pillow
python3 tools/lofi.py ~/Pictures/portret.jpg --name hero
python3 tools/lofi.py ~/Pictures/yes-girl.jpg --name yes-girl
python3 tools/lofi.py ~/Pictures/studio.jpg --name breakthrough
python3 tools/lofi.py ~/Pictures/nacht.jpg --name kitchen-beat
python3 tools/lofi.py ~/Pictures/klas.jpg --name ervarenofkunnen
```

Tegels: zet een `<img src="assets/img/naam.jpg" alt="..." loading="lazy">` in de `<span class="tile-media">`.

Filter instellen in `assets/css/style.css`: `--blur` (projectfoto's), `--blur-hero` (portret), `--grain`.

## Nog in te vullen

- [ ] Portret (hero) + foto's voor Breakthrough, Kitchen Beat, Ervaren of kunnen? + tegelfoto's
- [ ] Theater: welke vier stukken met Gavin-Viano, met jaartallen
- [ ] Links voor open brief, Boze Geesten, NOLAI (nu tegels zonder link)
- [ ] Alle `<p class="todo">`-regels weghalen

## Live zetten (GitHub Pages)

1. Repo `baarsjan/janbaars.com` (of vergelijkbaar), bestanden in de root.
2. Settings → Pages → Deploy from branch `main`, map `/`.
3. Custom domain `janbaars.com` (staat al in CNAME).
4. DNS bij je registrar: 4 A-records naar GitHub (185.199.108–111.153) + CNAME `www` → `baarsjan.github.io`.
5. Enforce HTTPS aanvinken zodra het certificaat er is.

Let op: stap 4 haalt de huidige Squarespace-site offline.
