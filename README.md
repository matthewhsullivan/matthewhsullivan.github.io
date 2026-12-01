# Matthew Sullivan — personal site

Source for my portfolio, live at **https://matthewhsullivan.github.io**.

Plain HTML, CSS, and a little JavaScript. No build step.

## How updates go live

Every push to `main` runs `.github/workflows/deploy.yml`, which:

1. Tests the site (`scripts/check_site.py`): links, images, videos, and the résumé exist; #section links resolve; HTML tags are balanced; no duplicate ids or missing alt text; no garbled text; CSS references exist; files fit GitHub's limits. JavaScript is syntax-checked with `node --check`.
2. Publishes the site to GitHub Pages.

If the check fails, nothing is published and the live site stays as it was. The URL never changes.
Each deploy also adds a version code to the CSS/JS links, so visitors always get the latest styling.
You can watch each deploy under the repo's **Actions** tab.

Repo setting this depends on: **Settings → Pages → Source = GitHub Actions**. (With "Deploy from a branch", GitHub would also publish every push without running the tests.)

## Editing

| What | Where |
|---|---|
| Everything except photos: hero, highlights, work cards, experience timeline, certifications, skills, about, contact | `index.html` |
| Each project's full story (opens in a pop-up from its card) | `index.html`, the `<dialog class="story" id="story-…">` blocks near the end |
| Photos and the camera | `gallery.html` |
| Old addresses (redirects) | `about.html`, `work.html`, `experience.html`, `photography.html` |
| Colors, fonts, base layout | `assets/css/site.css` (tokens at the top) |
| Homepage layout (cards, timeline, skills, pop-ups) | `assets/css/home.css`, `assets/js/home.js` |
| Photos / videos / résumé PDF | `assets/img`, `assets/video`, `assets/docs` |

Links like `/#brazil` open that project's full story directly.

To add a project, copy an existing work card (`<article class="case">`) and its matching `<dialog class="story">`, and give both a new id.

Keep videos under ~10 MB (720×1280 H.264 MP4 works well) so pages stay fast.
