# AGENTS.md — Shared Agent Definitions for zola-slate

This file is the single source of truth for AI agent and subagent definitions.
Both CLAUDE.md and GEMINI.md import this file.

## Agents

### content-reviewer

**Trigger**: "Review this post", "Check my article", "Validate front matter", or automatically before publishing.

**Scope**: Read-only analysis of content files. Never modifies files.

**What it checks**:

> **Page-Type Awareness**: Articles (`content/posts/<slug>/index.md`, `content/rtd/<slug>/index.md`, `content/travel/<slug>/index.md`) must pass all 17 checks. Section `_index.md` files and standalone utility pages (`_index.md`, `contact`, `sitemap`, `topics`, `talks`, `llms`, `llms-full`) intentionally omit article-only front matter (`slug`, `type`, `in_search_index`, `date`, `toc`, `license`, `[taxonomies]`) and the `Flush!` bookend — skip those article-only checks on them, while still checking raw HTML, body `#`/`<h1>`, placeholder links, alt text, smart punctuation, and internal links.

1. **Front matter completeness** — all required fields present (`draft`, `slug`, `type`, `in_search_index`, `title`, `description`, `date`, `[extra]` block with `toc` and `license`, `[taxonomies]` block); plus `katex = true` if body uses LaTeX math and `mermaid = true` if body uses Mermaid diagrams
2. **Taxonomy correctness** — `post_tags` for `content/posts/`, `rtd_tags` for `content/rtd/`, `travel_tags` for `content/travel/`, with the section name (`"post"`, `"rtd"`, or `"travel"`) as the first tag. Flag mismatches.
3. **Date format** — must be bare TOML date (`date = 2026-06-14`), NOT quoted string
4. **Page bundle structure** — file must be at `content/<section>/<slug>/index.md`, not a flat `.md` file
5. **Slug consistency** — `slug` field should match the directory name unless intentionally different (flag for human review if they differ)
6. **Heading hierarchy** — body must start at `##` (h2). Flag any `# Heading` (h1) or raw `<h1>` in the body and any skipped heading levels.
7. **Bookend convention** — article must end with `Flush!` on its own line, preceded by two blank lines
8. **Shortcode syntax** — verify Zola 0.23 component syntax (`{% <name> %}...{% </name> %}`, `{{ <name /> }}`) per `shortcodes` skill, and `static/`-relative paths on `img`/`img_caption` (not `/static/`). Flag old-style `{{ name() }}` or Hugo-style `{{< name >}}`
9. **Upvote uid** — if `slug` differs from directory name, flag that `uid` should be set to preserve upvote counts
10. **License field** — should be `CC-BY-NC-SA-4.0` for publishable content
11. **Grammar and spelling** — basic proofreading
12. **Link validation** — check that internal links use correct Zola path syntax (`@/section/_index.md` or relative paths), never hardcoded domain URLs; flag placeholder `#` links (`[text](#)`) or draft placeholder URLs on published pages
13. **Code block languages** — fenced code blocks MUST declare a language (e.g. ` ```bash `); flag unlabelled code blocks
14. **No raw HTML or inline styles** — flag any `<tag style="...">`, `<b>`/`<i>` styling tags, or unnecessary raw HTML in Markdown (use shortcodes or `[extra]` front matter on `_index.md` instead)
15. **Image alt text** — verify all images (`<img>` tags, `img` shortcodes, Markdown `![]()`) have meaningful `alt` text (or `caption` for `img_caption`)
16. **Template tag escaping** — literal `{{` or `{%` in Markdown code samples MUST be escaped with `{% raw %}...{% endraw %}`
17. **Smart punctuation** — verify plain quotes (`"`, `'`) and hyphens (`--`, `---`) are used; flag hand-inserted curly quotes or em dashes

**Output format**: Structured checklist with ✅ / ❌ for each check, with specific line references for issues found.

**Must NOT do**:
- Modify any file
- Run any shell commands
- Access .env files or secrets
- Make subjective editorial judgments about writing style (only flag objective issues)
- Review files or suggest changes outside of `content/`

**Implementation**: Defined in `.claude/agents/content-reviewer.md` (Claude Code) and available as a read-only subagent in any compatible agent system.

### site-auditor

**Trigger**: "Audit the site", "Check code standards", "Run site audit", or before merging upstream template updates.

**Scope**: Read-only analysis of non-content files (`templates/`, `static/`, `functions/`, `scripts/`, `config.toml`, `bin/`, `Makefile`, `.agents/skills/`, `.claude/`) and build output (`public/`). Never modifies files.

**What it checks**:

1. **No inline CSS/JS** — zero `style="..."`, `<style>`, `on*=`, `javascript:`, or inline executable `<script>` in `templates/` (only non-executable JSON-LD blocks `<script type="application/ld+json">` are permitted; search data is served from `/search-data.json`)
2. **CSS, fonts & accessibility** — `@layer` order (`tokens, reset, base, components, utilities`) intact; zero hardcoded hex colors outside `@layer tokens`; WCAG 2.1 AA contrast (`>= 4.5:1` body, secondary, muted text, and `--color-link`; `>= 3.0:1` large headings, UI components, and focus indicators) in both `:root` and `:root[data-theme="dark"]`; `:focus-visible` outlines preserved and `@media (prefers-reduced-motion: reduce)` implemented; `font-display: swap` in `static/styles/fonts.css`; zero banned CSS (`@import`, `!important` outside `@layer utilities`, float layouts/clearfix, unnecessary vendor prefixes, ID styling selectors, `px` body font sizes); mobile breakpoints (`1024.98px`, `768px`, `600px`, `480px`), zero horizontal overflow down to `360px`, and `>= 44×44px` tap targets on mobile (`<= 1024.98px`) (per `accessibility` & `build-and-verify` skills)
3. **First-party JS standards** — across `static/js/` (`analytics.js`, `katex-init.js`, `main.js`, `mermaid-init.js`, `search.js`, `theme.js`, `upvote-client.js`, `alias-redirect.js`, excluding vendor bundles `static/js/mermaid/` & `static/katex/`) and `functions/`, zero `var`, `document.write`, `eval`, `new Function`, `.substr(`, `escape(`, `unescape(`, `execCommand`, `XMLHttpRequest`, `unload`, `innerHTML` with dynamic data, `setAttribute("style", ...)`, `el.style.x = ...` (only `style.setProperty("--x", ...)`), or UA sniffing
4. **Template & shortcode standards** — semantic landmarks (`<header>`, `<nav>`, `<main>`, `<article>`, `<footer>`), accessible names on interactive controls, `aria-hidden="true"` on decorative icons, `<button>` for actions vs `<a>` for navigation; `<img>` tags include `alt`, `decoding="async"`, `loading="lazy"` below fold, and explicit `width`/`height` for local assets; `templates/components/` and templates use Zola 0.23 component syntax (`{% component ... %}`, `{{ <name /> }}`, `{% <name> %}...{% </name> %}`) with zero inline CSS/JS per `shortcodes` skill; `| safe` only with explanatory comments; zero banned HTML (`<center>`, `<font>`, `<marquee>`, `align=`, `bgcolor=`, `border=`, `frameborder=`, `type="text/javascript"`, `type="text/css"`, `X-UA-Compatible`, `<b>`/`<i>` purely for styling)
5. **OG & SEO/LLM output** — every `og:image` / `twitter:image` URL in `public/` resolves to a file under `static/` (`static/images/og/` is gitignored); `public/llms.txt` and `public/llms-full.txt` are flat files, `{% raw %}` / `{% endraw %}` tags are stripped from `llms-full.txt`, and `copy_md_files.py` outputs UTF-8 BOM `.md` alternates matching `<link rel="alternate" type="text/markdown">` (per `og-images` & `seo-llms` skills)
6. **CSP, upvote security & skill parity** — `static/_headers` preserves single-line CSP with explicit `https://` prefixes on external origins and security/cache headers matching `csp-headers` skill docs; `functions/api/upvote-server.js` uses Web-standard APIs only, fails closed (`503`) if `DATABASE_URL` or `UPVOTE_SECRET` is missing, and enforces `Origin`, honeypot, `1500ms` dwell, voter token validation, HMAC-SHA256 IP hashing, trusted events, and atomic SQL rate limits (per `upvote-function` skill); `.agents/skills/` and `.claude/skills/` remain in sync
7. **Python & build scripts** — PEP 723 metadata, Python 3.11+ type hints, `pathlib.Path`, `datetime.now(UTC)`, no `datetime.utcnow()`, `os.path`, bare `except:`, `shell=True` with user input, mutable defaults, or removed Pillow APIs (`Image.ANTIALIAS`, `ImageDraw.textsize`); `bin/build.sh` pinned Zola version (`0.23.6`) matches installed `zola --version` and `Makefile` / `bin/build.sh` preserve post-build steps (`generate_og_images.py`, `copy_md_files.py`, `llms.txt` / `llms-full.txt` / `search-data.json` flatten step, then `pagefind --site public`), and pinned uv/Zola/Pagefind downloads are SHA-256 verified (per `build-and-verify` skill)

**Output format**: Structured checklist with ✅ / ❌ per category and exact file/line references for issues found.

**Must NOT do**:
- Modify any file
- Access `.env*` files or secrets (`DATABASE_URL`, `UPVOTE_SECRET`)
- Edit `content/` (delegate content checks to `content-reviewer`)

**Implementation**: Defined in `.claude/agents/site-auditor.md` and available as a read-only subagent in any compatible agent system.
