---
name: build-and-verify
description: "Use when building the site, checking for errors, verifying the build output, or checking Zola version compatibility. Covers the full build pipeline, Zola version verification, and common error patterns."
---

# Build and Verify

## When to Use

- Building the site locally
- Checking for build errors or warnings
- Verifying Zola version compatibility
- Running the full build pipeline (including OG images and llms.txt)
- Diagnosing build failures

## Zola Version Verification

**ALWAYS check the installed Zola version before building.** The project pins Zola to a specific version in `bin/build.sh`.

### Step 1: Check installed version

```bash
zola --version
```

### Step 2: Check project-pinned version

```bash
grep -o 'zola.*[0-9]\+\.[0-9]\+\.[0-9]\+' bin/build.sh | head -1
```

The version in `bin/build.sh` is the source of truth (currently `0.23.6`).

### Step 3: If versions differ

1. **Installed version is OLDER than pinned**: Warn the user. The build may fail or produce incorrect output due to missing features.
2. **Installed version is NEWER than pinned**: Check the [Zola changelog](https://github.com/getzola/zola/blob/master/CHANGELOG.md) and [Tera changelog](https://github.com/Keats/tera/blob/master/CHANGELOG.md) for breaking changes between the pinned version and the installed version. Specifically look for:
   - Deprecated template syntax, filters, or functions
   - Changed front matter field handling
   - Modified shortcode/component syntax
   - Search index format changes
   - Feed generation changes
   - Markdown rendering changes
3. **Report findings** to the user with specific changelog references before proceeding.

### Step 4: If updating the pinned version

When the user asks to update the Zola version:

1. Check the [Zola changelog](https://github.com/getzola/zola/blob/master/CHANGELOG.md) and [Tera changelog](https://github.com/Keats/tera/blob/master/CHANGELOG.md) for ALL versions between current pin and target
2. List every breaking change and deprecation
3. Search the codebase for affected patterns:
   ```bash
   # Example: search for deprecated syntax patterns
   grep -rn 'PATTERN' templates/ content/ config.toml
   ```
4. Propose code changes to fix deprecations
5. Update the version in `bin/build.sh` (both the version check and the download URL)
6. Run `zola build` and `zola check` to verify
7. Present a summary of all changes made

## Build Pipeline

### Quick build (Zola only)

```bash
zola build
```

Output: `public/` directory. Takes ~6 seconds.

### Full build (with OG images and llms.txt)

```bash
make build
```

This runs five steps in sequence:
1. `zola build` — generates HTML, CSS, JS, search index, feeds, sitemap
2. `uv run scripts/generate_og_images.py` — generates OG social preview images
3. `uv run scripts/copy_md_files.py` — copies raw .md files to public/ for LLM consumption
4. Flattens `public/<name>/index.html` → `public/<name>` for `llms.txt`, `llms-full.txt` and `search-data.json`
5. `pagefind --site public` — builds the search index in `public/pagefind/` from elements marked `data-pagefind-body` (pages with `in_search_index = false` are skipped). Runs last so only final HTML is indexed. Set `PAGEFIND=/path/to/pagefind` if it is not on `PATH`.

`bin/build.sh` (Cloudflare Pages) additionally installs pinned uv (`UV_VERSION`), Zola (`ZOLA_VERSION`) and Pagefind (`PAGEFIND_VERSION`) from GitHub release tarballs and verifies each against a pinned SHA-256 before extracting. When bumping either version, update its `*_SHA256` from the release asset digest.

### Local preview (includes drafts)

```bash
zola serve --drafts
# or
make preview
```

Server runs at `http://127.0.0.1:1111` with live reload. `zola serve` has no Pagefind index, so only project/service search works there; run `make preview-search` (full build + `pagefind --serve`) to test post search.

### Verification checks

```bash
# Check for broken internal links, external links, and front matter errors
zola check

# In offline or sandboxed environments with no outbound network access:
zola check --skip-external-links

# Check for broken external links (requires lychee — optional)
make check-links
```

## What to Verify After Building

1. **`zola check` passes** — no orphan pages, no broken internal links (use `--skip-external-links` only when offline, and note external links as unverified)
2. **`zola build` completes without warnings** — watch for:
   - "Warning: Found an internal link" (broken `@/` references)
   - "Warning: Page not found" (missing referenced pages)
   - "Warning: Taxonomy" (undefined taxonomy names)
3. **OG images generated & matched** — check `static/images/og/` for expected PNG files and confirm every `og:image` URL in `public/` resolves to a file under `static/`
4. **Search index built** — `public/pagefind/pagefind.js` exists and the Pagefind log shows the expected page count
5. **llms.txt exists as flat file** — `public/llms.txt` and `public/llms-full.txt` should be files (not directories), and `llms-full.txt` should not contain unstripped `{% raw %}` tags
6. **Grep diff & first-party code for forbidden patterns (Definition of Done)**:
   ```bash
   git diff | grep -E 'style=|(<style)|on[a-z]+=|javascript:|(\bvar\b)|!important|@import|document\.write'
   grep -rnE '\bvar\b|document\.write|\beval\(|new Function|\.substr\(|escape\(|unescape\(|execCommand|XMLHttpRequest|innerHTML|unload' static/js/analytics.js static/js/katex-init.js static/js/main.js static/js/mermaid-init.js static/js/search.js static/js/theme.js static/js/upvote-client.js static/js/alias-redirect.js functions/
   ```
   (Exclude third-party vendor bundles `static/js/mermaid/` and `static/katex/` when scanning JS.)
   Must return zero matches. If any forbidden patterns exist, refactor to follow code standards.
6. **CSP & Security check**: If any external origin was added, ensure `static/_headers` was updated and approved, and uses explicit `https://` scheme prefixes.
7. **Color contrast & fonts check**: If CSS changed, verify WCAG AA contrast (`>= 4.5:1` body/muted text, `>= 3.0:1` UI/headings) in both light and dark themes, and confirm `font-display: swap;` in `static/styles/fonts.css`.
8. **Mobile mode & responsive check**:
   - The site's primary mobile breakpoint is `@media screen and (max-width: 1024.98px)` (desktop starts at `min-width: 1025px`).
   - Narrow screen ladder: `768px`, `600px`, and `480px`.
   - Verify any UI change down to `360px` viewport width.
   - Confirm zero horizontal page scroll (`overflow-x: hidden`), proper text wrapping, and touch targets >= 44×44px.

## Make Targets Reference

| Target | Command | What it does |
|---|---|---|
| `make build` | `zola build` + OG images + copy .md + llms.txt fix | Full production build |
| `make preview` | `zola serve --drafts` | Local dev server with drafts |
| `make og-images` | `uv run scripts/generate_og_images.py` | Generate OG social preview images |
| `make check-links` | `lychee "public/**/*.html"` | Check for broken links (requires lychee) |
| `make post Title, Desc` | `./bin/post Title, Desc` | Scaffold a new post |
| `make rtd Title, Desc` | `./bin/rtd Title, Desc` | Scaffold a new RTD article |
| `make travel Title, Desc` | `./bin/travel Title, Desc` | Scaffold a new travel entry |

## Deprecated & Banned Patterns Quick Reference

These patterns MUST NOT exist in the codebase. If found, refactor immediately.

### HTML (in `templates/`)

| Banned | Replacement |
|---|---|
| `<center>`, `<font>`, `<marquee>` | CSS classes |
| `align=`, `bgcolor=`, `border=` attributes | CSS classes |
| `frameborder=` | CSS `border: none` |
| `type="text/javascript"` | Omit (default for `<script>`) |
| `type="text/css"` | Omit (default for `<style>`) |
| `X-UA-Compatible` meta | Remove entirely |
| `<b>` / `<i>` for styling | `<strong>` / `<em>` or CSS |
| `style="..."` attributes | CSS classes in `main.css` |
| `<style>` blocks | External `main.css` |
| `onclick=` / `on*=` handlers | `addEventListener` in external JS |
| `javascript:` URLs | `addEventListener` in external JS |
| Inline `<script>` (executable) | External JS files (exception: `<script type="application/ld+json">`) |

### CSS (in `static/styles/main.css`)

| Banned | Replacement |
|---|---|
| `@import` | `<link>` in HTML or CSS layers |
| `!important` (outside `@layer utilities`) | Increase specificity or refactor |
| Float-based layout / clearfix hacks | Flexbox or Grid |
| Vendor prefixes (without proven need) | Standard properties |
| ID selectors for styling (`#id {}`) | Class selectors |
| Hardcoded hex colors outside `@layer tokens` | Use `--color-*` custom properties |
| `px` font sizes on body text | Use `rem` / `clamp()` / `var(--step-*)` |

### JavaScript (in `static/js/`, excluding vendor bundles)

| Banned | Replacement |
|---|---|
| `var` | `const` / `let` |
| `document.write` | DOM manipulation |
| `eval()` / `new Function` | Direct code |
| `.substr()` | `.slice()` |
| `escape()` / `unescape()` | `encodeURIComponent()` / `decodeURIComponent()` |
| `document.execCommand` | `navigator.clipboard` |
| `XMLHttpRequest` | `fetch` with `AbortController` |
| `unload` event | `pagehide` event |
| `innerHTML` with dynamic data | `textContent` or `createElement` |
| `el.style.x = ...` | `el.style.setProperty("--x", value)` + CSS |
| `setAttribute("style", ...)` | Toggle classes or `data-*` attributes |
| UA sniffing | Feature detection |

### Python (in `scripts/`)

| Banned | Replacement |
|---|---|
| `datetime.utcnow()` | `datetime.now(UTC)` |
| Bare `except:` | `except Exception:` or specific |
| `os.path` | `pathlib.Path` |
| `Image.ANTIALIAS` | `Image.Resampling.LANCZOS` |
| `ImageDraw.textsize` | `textbbox` / `textlength` |
| `shell=True` with user input | `subprocess.run(list, check=True)` |
| Mutable default arguments | `None` default + `if arg is None: arg = []` |

### Zola / Tera (in `templates/` and `content/`)

| Banned | Replacement |
|---|---|
| `{{ shortcode() }}` (old syntax) | `{{ <shortcode /> }}` (component syntax) |
| `{{< shortcode >}}` (Hugo syntax) | `{% <shortcode> %}...{% </shortcode> %}` |
| Deprecated Tera filters | Check [Tera changelog](https://github.com/Keats/tera/blob/master/CHANGELOG.md) |
| Deprecated Zola functions | Check [Zola changelog](https://github.com/getzola/zola/blob/master/CHANGELOG.md) |

## Common Error Patterns

| Error | Cause | Fix |
|---|---|---|
| `Failed to parse front matter` | Quoted date (`"2026-06-14"`) or missing `+++` | Use bare TOML date, ensure `+++` delimiters |
| `Taxonomy not found` | Using `tags` instead of `post_tags`/`rtd_tags`/`travel_tags` | Use the section-specific taxonomy name |
| `Component not found` | Wrong shortcode syntax | Use Zola 0.23 component syntax: `{% <name> %}` |
| `Image not found` | Wrong path in `get_image_metadata` | Path must be relative to project root, starting with `static/` |
| OG generation fails | Missing fonts in `scripts/fonts/` | Ensure `Roboto-Bold.ttf` and `Roboto-Regular.ttf` exist |

