# jsusaki.github.io

Personal site, built with [Hugo](https://gohugo.io) and its own small theme, `abstract`. Pushing to `main` builds and deploys it via GitHub Actions.

## Layout

```
hugo.toml                          site config: title, menu, footer links
content/about.md                   About + contact (/contact/ redirects here)
content/blog/<slug>/index.md       one folder per post
content/projects/<slug>/index.md   one folder per project
static/                            files served as-is (favicons)
themes/abstract/                   the theme, edit freely
  layouts/baseof.html              page shell
  layouts/home.html                home: cube animation + tagline
  layouts/list.html                section pages: cover grid
  layouts/single.html              posts/pages: title, date, tags, TOC, prev/next
  layouts/_partials/               head, header, footer
  assets/css/main.css              all styling (one file)
  assets/js/cubes.js               home page cube animation (no libraries)
```

## Everyday use

```powershell
hugo new content blog/my-post/index.md   # new post (starts as draft)
hugo server -D                           # preview at http://localhost:1313, drafts included
```

Set `draft = false` (or delete the line) to publish, then commit and push.

- **Cover image:** put `cover.png` (or `.jpg`/`.webp`) in the post folder; the grid picks it up automatically.
- **Tags:** `tags = ["games", "ai"]` in the front matter; they link to `/tags/<tag>/`.
- **No TOC on a page:** `toc = false` in its front matter.

## Upgrading Hugo

Install the new version locally, check `hugo server`, then bump `HUGO_VERSION` in `.github/workflows/hugo.yml` to match.
