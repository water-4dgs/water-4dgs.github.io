# Water-4DGS project page

Static academic project page for GitHub Pages.

## Local preview

```bash
cd /home/jiang/code/4DGS/project-page
python -m http.server 8765
```

Open `http://127.0.0.1:8765/`.

## Deploy to https://water-4dgs.github.io/

1. Create a GitHub **user or organization** named `water-4dgs` (or a repo `water-4dgs.github.io`).
2. Push the contents of this folder to the `main` (or `gh-pages`) branch root:

```bash
cd /home/jiang/code/4DGS/project-page
git init
git add .
git commit -m "Add Water-4DGS project page"
git branch -M main
git remote add origin git@github.com:water-4dgs/water-4dgs.github.io.git
git push -u origin main
```

3. In repo Settings → Pages, publish from `main` / root.
4. After arXiv / de-anonymization: replace “Anonymous Authors”, enable Code / arXiv buttons, and update BibTeX.

## Contents

- Interactive A/B slider over GT / Water-4DGS / Deformable 3DGS / SeaAnchor-GS / WaterSplatting
- Per-sequence time scrubber (7 test views)
- Paper figures + compressed teaser video
- Code marked **coming soon** (as requested)

Assets are web-resized JPEGs + a ~2.7 MB teaser; source renders stay in the research tree.
