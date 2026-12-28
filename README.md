# jsusaki.github.io

Personal site, built with [Hugo](https://gohugo.io) and its own small theme, `abstract`. Pushing to `main` builds and deploys it via GitHub Actions.

## Layout

```
hugo.toml                          site config: title, menu, footer links
content/_index.md                  home page intro text
content/about.md                   About + contact (/contact/ redirects here)
content/blog/_index.md             blog section; `view = "list"` shows a dated list
content/blog/<slug>/index.md       one folder per post
content/projects/<slug>/index.md   one folder per project
static/                            files served as-is (favicons, and web games in projects/<slug>/play/, shown with {{< game >}})
themes/abstract/                   the theme, edit freely
  layouts/baseof.html              page shell
  layouts/home.html                home: cube animation, intro, 5 most recent pages
  layouts/list.html                section pages: cover grid, or a dated list
  layouts/single.html              posts/pages: title, date, tags, TOC, prev/next
  layouts/_partials/               head, header, footer, date, entries (dated list)
  assets/css/main.css              all styling (one file)
  assets/js/cubes.js               home cube: unknown → decompose → known → recompose; glitch strength follows entropy; data labels, bit row, music hits trigger glitches (no libraries). Header switches for music (static/audio/glitch_synth_master.mp3, carries across pages), glitch sfx and invert (the page as its negative); titles decode, clicks hiss, pages swap in place so the music never stops (site.js); page changes tear (main.css)
```

## Everyday use

```powershell
hugo new content blog/my-post/index.md        # new post (starts as draft)
hugo new content projects/my-project/index.md  # new project, with the standard sections
hugo server -D                           # preview at http://localhost:1313, drafts included
```

Set `draft = false` (or delete the line) to publish, then commit and push.

- **Projects** share one layout: `summary` and `repo` in the front matter, then Problem (optional), Features, Design, Next steps, Resources. `archetypes/projects.md` sets it up.
- **Cover image:** put `cover.png` (or `.jpg`/`.webp`) in the post folder; the grid picks it up automatically.
- **Tags and RSS:** both off. To turn one on, remove its entries from `disableKinds` in `hugo.toml` (`"taxonomy", "term"` for tags, `"rss"` for the feed); for tags, also add `tags = ["games", "ai"]` to posts.
- **No TOC on a page:** `toc = false` in its front matter.

## Upgrading Hugo

Install the new version locally, check `hugo server`, then bump `HUGO_VERSION` in `.github/workflows/hugo.yml` to match.
