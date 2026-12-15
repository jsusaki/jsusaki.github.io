# jsusaki.github.io

Personal site, built with [Hugo](https://gohugo.io) and the [PaperMod](https://github.com/adityatelange/hugo-PaperMod) theme. Pushing to `main` builds and deploys it via GitHub Actions.

## Layout

```
hugo.toml            site config (menu, params)
content/about.md     About + contact
content/blog/<slug>/index.md      one folder per post; images sit next to it
content/projects/<slug>/index.md  one folder per project
layouts/             overrides for theme templates (copy a theme file here, never edit themes/)
static/              files served as-is (favicons)
themes/PaperMod      theme, as a git submodule
```

## Everyday use

```powershell
git clone --recurse-submodules https://github.com/jsusaki/jsusaki.github.io
hugo new content blog/my-post/index.md   # new post (starts as draft)
hugo server -D                           # preview at http://localhost:1313, drafts included
```

Set `draft = false` (or delete the line) to publish, then commit and push.

A cover image: drop `cover.png` in the post folder and add

```toml
[cover]
image = "cover.png"
```

## Upgrading

- Theme: `git submodule update --remote themes/PaperMod`, check `hugo server`, commit.
- Hugo: install the new version locally, then bump `HUGO_VERSION` in `.github/workflows/hugo.yml` to match.
