---
name: shortcodes
description: "Use when creating, editing, or debugging Zola shortcodes (components). Covers available shortcode templates, their parameters, usage syntax, and how to add new ones."
---

# Shortcodes (Components)

## When to Use

- Using a shortcode in content Markdown
- Creating a new shortcode template
- Debugging a shortcode that isn't rendering correctly
- Checking which shortcodes are available and their parameters

## Zola 0.23 Component Syntax

Zola 0.23+ uses **component syntax** (not the legacy `{{ shortcode() }}` or Hugo-style `{{< shortcode >}}`).

### Two forms

| Form | Syntax | Use when |
|---|---|---|
| **Inline** (self-closing) | `{{ <name param="value" /> }}` | No body content needed |
| **Block** (with body) | `{% <name param="value"> %}body{% </name> %}` | Wraps Markdown body content |

### Key rules

- Component templates live in `templates/components/` (not `templates/shortcodes/`).
- The template filename (minus `.html`) is the component name.
- Parameters are passed as named arguments: `param="value"` or `param={variable}`.
- Body content is available in the template as `{{ body }}`.

## Available Components

### `img` — Responsive image with optional AVIF/WebP

**Template**: `templates/components/img.html`

**Syntax**: `{{ <img path="images/photo.jpg" alt="Description" /> }}`

| Parameter | Required | Default | Description |
|---|---|---|---|
| `path` | ✅ | — | Path relative to `static/` (e.g. `images/photo.jpg`) or full `https://` URL |
| `alt` | ✅ | `""` | Meaningful alt text (accessibility requirement) |
| `loading` | ❌ | — | `"lazy"` for below-fold images |
| `class` | ❌ | — | CSS class(es) to add to `<img>` |
| `avif` | ❌ | — | Path to AVIF variant for `<picture>` `<source>` |
| `webp` | ❌ | — | Path to WebP variant for `<picture>` `<source>` |

**How it works**: Uses `get_image_metadata(path)` to auto-derive `width` and `height`, then renders a `<picture>` element if AVIF/WebP variants are provided, or a plain `<img>` otherwise. Always adds `decoding="async"`.

### `img_caption` — Image with caption

**Template**: `templates/components/img_caption.html`

**Syntax**: `{{ <img_caption path="images/photo.jpg" caption="My caption" /> }}`

| Parameter | Required | Default | Description |
|---|---|---|---|
| `path` | ✅ | — | Path relative to `static/` |
| `caption` | ✅ | — | Caption text (also used as `alt`) |

**How it works**: Renders a `<figure>` with `<img>` and `<figcaption>`. Auto-derives dimensions via `get_image_metadata`. Always adds `loading="lazy"` and `decoding="async"`.

### `admonition` — GitHub-style alert box

**Template**: `templates/components/admonition.html`

**Syntax** (block):
```markdown
{% <admonition kind="note"> %}
Your Markdown content here.
{% </admonition> %}
```

| Parameter | Required | Default | Description |
|---|---|---|---|
| `kind` | ✅ | — | One of: `note`, `tip`, `important`, `warning`, `caution` |

**How it works**: Renders a styled alert box matching GitHub's alert syntax. Each kind has its own icon and color scheme defined in `static/styles/main.css` using `--color-{kind}-*` custom properties.

### `youtube` — Privacy-friendly YouTube embed

**Template**: `templates/components/youtube.html`

**Syntax**: `{{ <youtube id="dQw4w9WgXcQ" /> }}`

| Parameter | Required | Default | Description |
|---|---|---|---|
| `id` | ✅ | — | YouTube video ID (the part after `v=`) |

**How it works**: Renders a responsive 16:9 iframe using `youtube-nocookie.com` for privacy. The iframe origin must be allowed in `static/_headers` CSP `frame-src`.

### `icon` — Inline SVG icon

**Template**: `templates/components/icons.html`

**Syntax**: `{{ <icon name="github" /> }}` or `{{ <icon name="heart" class="heart-icon" /> }}`

| Parameter | Required | Default | Description |
|---|---|---|---|
| `name` | ✅ | — | Icon name (see list below) |
| `class` | ❌ | `""` | Additional CSS class(es) |

**Available icons**: `network`, `git-fork`, `book-text`, `code`, `at-sign`, `server`, `menu`, `x`, `search`, `home`, `arrow-down`, `arrow-up`, `moon`, `sun`, `copy`, `external-link`, `check`, `github`, `x-logo`, `linkedin`, `facebook`, `send`, `mail`, `rss`, `star`, `chevron-left`, `chevron-right`, `single-chevrons-down`, `single-chevrons-up`, `chevrons-down`, `chevrons-up`, `info`, `zap`, `alert-circle`, `alert-triangle`, `x-octagon`, `file-text`, `hash`, `map`, `copy-link`, `whatsapp`, `heart`, `calendar`, `clock`, `timer`, `enter`, `cc-logo`, `cc-by`, `cc-nc`, `cc-sa`.

**How it works**: Renders an inline `<svg>` with `viewBox="0 0 24 24"`, `stroke="currentColor"`, and `aria-hidden="true"`. Icons inherit text color via `currentColor`.

### `upvote` — Upvote widget

**Template**: `templates/components/upvote.html`

**Syntax**: Used internally in `templates/page.html`, not in content Markdown.

**How it works**: Renders the upvote form with honeypot field. See the `upvote-function` skill for details.

## Creating a New Component

1. Create `templates/components/<name>.html`
2. Define parameters at the top: `{% component <name>(param1, param2="default") %}`
3. Use parameters in the template body: `{{ param1 }}`
4. For block components, use `{{ body }}` to render the wrapped content
5. End with `{% endcomponent <name> %}`
6. **No inline styles** — add CSS to `static/styles/main.css`
7. **No inline JS** — add JS to an external script file
8. Update this skill document with the new component's parameters and usage
9. Run `zola check` and `zola build` to verify

## Common Mistakes

| Mistake | Fix |
|---|---|
| `{{ shortcode() }}` | Use `{{ <shortcode /> }}` (component syntax) |
| `{{< shortcode >}}` | Use `{% <shortcode> %}...{% </shortcode> %}` |
| Missing `alt` on `img` | Always provide meaningful alt text |
| `path` starting with `/static/` | Use path relative to `static/` (e.g. `images/photo.jpg`) |
| Literal `{{` or `{%` in code blocks | Wrap in `{% raw %}...{% endraw %}` |
