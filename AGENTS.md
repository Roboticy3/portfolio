## Principles

- **Simple over custom:** built with [Astro](https://astro.build/) using plain Markdown pages and minimal configuration.
- **Easy local development & deployment:** standard Node.js workflows (`npm install`, `npm run dev`, `npm run build`).
- **Organization = layout:** the folder and file structure inside `src/pages/` maps directly to the site's URLs.

## Testing

 - To test new features, use `npm run dev -- --test` or `npm run build -- --test` to run the website with
 a test suite of content located in src-content-test and media-content-test, or
 create playwright scripts to target the test run.

## Project structure

```text
.
├─ public/                 # Static files served as-is (images, media, etc.)
│  └─ media/               # Put local images/media here (reference as /media/...)
├─ src/
│  ├─ components/
│  │  └─ AboutSidebar.astro # Renders the persistent left sidebar
│  ├─ layouts/             # Page layouts
│  ├─ pages/               # Your content (Markdown) — structure mirrors the site
│  │  ├─ index.md          # /
│  │  ├─ about.md          # /about/ (longer-form about content)
│  │  └─ blog/
│  │     ├─ index.md       # /blog/
│  │     ├─ my-first-post.md
│  │     └─ notes/
│  │        └─ second-note.md  # /blog/notes/second-note/
│  └─ sidebar.md           # Markdown content for the left sidebar (shown on every page)
├─ src-content-test/       # Sandboxed Markdown content used with `--test`
├─ scripts/astro.mjs       # Launcher that handles the `--test` flag
├─ astro.config.mjs
└─ package.json
```

## Adding content

1. Create a new `.md` file in `src/pages/` (or a subfolder).
2. Add frontmatter at the top to set the title/layout:

   ```md
   ---
   layout: ../layouts/MarkdownLayout.astro
   title: "My New Post"
   date: "2026-11-11"
   description: "Optional short description"
   ---

   Write your content here in GitHub-style Markdown.
   ```

   > Adjust the `layout` path based on how deeply nested the file is (e.g. `../../layouts/MarkdownLayout.astro` inside `blog/`).

3. Save the file — its location determines its URL. For example, `src/pages/projects/cool-thing.md` becomes `/projects/cool-thing/`.

### Automatic section indexes

Any `index.md` inside a section folder (for example `src/pages/blog/index.md`) automatically gets an **Entries** list of the other Markdown files in that folder and its subfolders. There is no link list to maintain by hand.

- Entries use each file's `title`, `description`, and `date` frontmatter.
- Entries are sorted by `date`, newest first. Undated entries go last, sorted by title.
- Files named `index.md` are never listed. The site root (`src/pages/index.md`) is the home page, so it does not get a generated list.
- Add `entries: false` to a section index's frontmatter to opt out of the generated list.

### Sidebar content

- The left sidebar is rendered from Markdown in `src/sidebar.md` and shown on every page. Edit it like any other content (text, links, images, etc.).
- Use `src/pages/about.md` for longer-form personal content if desired.

### Rotating media

To pick a random embed on every page load, put a Markdown list directly under a `<rotate>` line:

```md
<rotate>
- ![pfp](media/pfp1.jpg)
- ![pfp](media/pfp2.jpg)
- ![pfp](media/pfp3.jpg)
```

The `<rotate>` marker is removed and one list item is shown at random. Each option can be an image, a figure, or another embedded media element. Keep the list items on consecutive lines — a blank line ends the block.

### Embedding local games

Use an ordinary Markdown image whose URL points at a game's `build/` folder:

```md
![The game Lageta](/games/Lageta/build)
```

The alt text becomes the iframe title. Folder routes get a trailing slash automatically so relative asset URLs inside the embedded site resolve correctly.

The normal `<style>` marker works on game embeds too. It is applied to the iframe wrapper:

```md
<style="min-height: 800px;">![The game Lageta](/games/Lageta/build)
```

Astro already handles the route in every mode: `npm run dev` serves `public/` directly, `npm run build` copies it into `dist/`, and `npm run preview` serves those copied files from the same path. No separate server or route file is needed — just drop a game's build folder in `public/games/<name>/build/`.

Subroutes stay inside the mount. Navigation calls (`location.pathname`, `location.href`, `assign`, `replace`) and absolute links in the game are redirected to the mounted route; root-absolute media such as `/hover.wav` is remapped too. The mount path is passed to the iframe through its `name`, so the rewritten script does not depend on the embedded page's own URL. SvelteKit games also get their inline `base` set from that path, so folder routes such as `/campaign/` render the correct page. Each subroute's `.html` file is also reachable at its clean URL (`.../build/tutorial/Tutorial`). This happens on the fly in dev and in the copied files during build.

### Embedding media

- **Local files:** put images/media in `public/media/` and reference them by path (e.g. `/media/example.svg`).
  ```md
  ![Alt text](/media/example.svg)
  ```
- **HTML embeds:** standard HTML works inside Markdown, so you can include images, iframes, audio/video, etc. (see `src/pages/blog/my-first-post.md` for working image and YouTube embed examples). Avoid wrapping embeds in code fences unless you want to show the syntax.

Media is automatically contained within the sidebar or center column. To customize a single embed, put a `<style>` marker before it on the same line:

```md
<style="width:50%;">![Half-width image](/media/example.jpg)
<style="width:50%;"><iframe src="https://example.com/embed"></iframe>
```

The marker is removed and its CSS is applied to the embed element. Normal containment rules still apply, so an embed cannot grow wider than its container.

Images placed inline with text (in the same paragraph) automatically shrink to about the text height, so they flow with the sentence:

```md
Here is an inline icon ![logo](/media/logo.svg) in a sentence.
```

If you set a size with the `<style>` marker, the image keeps that size instead:

```md
Here is a larger inline image <style="width:120px;">![chart](/media/chart.png) in a sentence.
```

Images that sit alone in their own paragraph are treated as standalone block media and keep their normal size.

### Rows of media

Put two or more media items on the same line to place them side by side. Images, local audio/video, and Google Drive embeds can be mixed freely:

```md
![Left video](https://drive.google.com/file/d/FILE_ID/view) ![Right image](/media/example.jpg)
```

Automatic sizing gives visual items the same height, with each width proportional to its aspect ratio. Audio keeps a fixed control width and caps the height of the visual items. An item with a `<style>` size opts out of automatic sizing.

### Downloadable media links

Links that point into a local media folder are rendered with the `download` attribute:

```md
[zip file](media/zip)
```

Both `media/` and `media-content-test/` (sandbox) paths are recognised, relative or absolute. Relative media paths resolve from the site root so nested pages link to the right file, and query strings and anchors are preserved.

### Embedding Google Drive media

Public Google Drive **files** can be embedded with ordinary Markdown image syntax — no special marker is needed:

```md
![My video](https://drive.google.com/file/d/FILE_ID/view?usp=sharing)
```

During the build, the file's MIME type is read from Drive's preview page (with the direct download endpoint as a fallback). Images become `<img>` elements using Drive's thumbnail endpoint; videos, audio, and native Drive files use Drive's own `/preview` iframe because Google blocks cross-origin `<video>`/`<audio>` requests. Alt text becomes the embed title, `<style>` markers size the embed wrapper, and a `resourcekey` in the sharing URL is preserved. Folder URLs are not expanded. Files must be shared as "Anyone with the link"; if Google does not report a supported MIME type, the original link is left unchanged.

Drive embeds work in media rows with images and local media. Run `npm run test:gdrive` and `npm run test:media-rows` for the offline unit tests, or open `/google drive/` with `npm run dev -- --test` for a browser check against a live public file.

### Paragraph thief

Every 5–15 minutes a small SVG raccoon runs from right to left along the bottom of the viewport and carries off the lowest visible paragraph in the article. The paragraph is only hidden, so its box keeps its space (no reflow in the article) and it comes back on reload. Add `?thief` to a page URL to preview a run after about a second.

The behavior lives in `src/components/ParagraphThief.astro` and is included from `BaseLayout.astro`, so it applies to every page. It skips plain-text-free paragraphs (media, tables, code), respects `prefers-reduced-motion`, and only runs while the tab is visible. Run `npm run test:thief` for the Playwright regression check, which uses the sandbox page `/thief/`.

## Local development

Requirements: [Node.js](https://nodejs.org/) (v18+ recommended).

```bash
npm install
npm run dev
```

Then open the local URL shown in the terminal (usually `http://localhost:4321`).

## Build

```bash
npm run build
npm run preview   # preview the production build locally
```

The static site is output to `dist/`.

## Testing with sandboxed content

To load Markdown pages and the sidebar from `src-content-test/` instead of `src/`, pass the `--test` flag:

```bash
npm run dev -- --test
npm run build -- --test
```

- Pages come from `src-content-test/pages/` instead of `src/pages/`.
- The sidebar comes from `src-content-test/sidebar.md` instead of `src/sidebar.md`.
- Layouts and components still come from `src/`, so only the Markdown content changes.
- `--content-test` is accepted as an alias for `--test`.

The sandbox includes `/broken-media/`, which uses `![pfp](media/pfp.png)` to test missing-media handling.

Missing local images are rendered as regular root-relative URLs instead of build-time imports. That means the build succeeds and the browser displays the image's alt text when the media 404s — for example, `![pfp](media/pfp.png)` displays `pfp`.

Without the flag, the site uses `src/` as usual.

## Deployment

Because this builds to a static `dist/` folder, it can be deployed easily to many hosts:

- **GitHub Pages:** build in CI and publish the `dist/` folder (or use an Astro GitHub Pages action).
- **Netlify:** build command `npm run build`, publish directory `dist`.
- **Vercel / Cloudflare Pages:** framework preset Astro, or build `npm run build` with output `dist`.
- **Any static host:** upload the contents of `dist/`.

No server or database is required — content lives in Markdown files in the repository.