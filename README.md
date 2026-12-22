<div align="center">

# pankaj.xyz

My personal website, blog, and digital home on the internet.

<p align="center">
  <a href="https://pankaj.xyz"><img src="https://img.shields.io/badge/Website-pankaj.xyz-00BFA5?style=for-the-badge&logo=safari&logoColor=white" alt="Website"></a>
  <a href="https://github.com/iPankajKumar93"><img src="https://img.shields.io/badge/GitHub-iPankajKumar93-7C3AED?style=for-the-badge&logo=github&logoColor=white" alt="GitHub"></a>
</p>

<p align="center">
  <a href="https://www.getzola.org/"><img src="https://img.shields.io/badge/Built%20with-Zola-D32F2F?style=for-the-badge&logo=zola" alt="Built with Zola"></a>
  <a href="https://pages.cloudflare.com/"><img src="https://img.shields.io/badge/Deployed%20on-Cloudflare%20Pages-F38020?style=for-the-badge&logo=cloudflare" alt="Deployed on Cloudflare Pages"></a>
  <a href="https://pankaj.xyz"><img src="https://img.shields.io/badge/Website-UP-success?style=for-the-badge" alt="Website Status"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/Source%20Code-GPLv3-blue?style=for-the-badge" alt="Source Code License"></a>
  <a href="LICENSE-CONTENT"><img src="https://img.shields.io/badge/Content-CC%20BY--NC--SA%204.0-FF1493?style=for-the-badge" alt="Content License"></a>
  <a href="THIRD-PARTY-LICENSES.md"><img src="https://img.shields.io/badge/3rd%20Party-Licenses-blueviolet?style=for-the-badge" alt="3rd Party Licenses"></a>
</p>

</div>

---

## 🌐 Overview

This repository contains the complete source for my personal site - a fast, minimal static site built with [Zola](https://www.getzola.org/) and served via Cloudflare Pages. The theme used is my own open-source theme, [zola-slate](https://github.com/iPankajKumar93/zola-slate), which was originally customized from its [bearblog](https://codeberg.org/alanpearce/zola-bearblog) roots, with significant UX improvements, a Geist + Instrument Serif + JetBrains Mono font stack, a stone-palette WCAG-compliant color system, and a range of interactive features built in vanilla JavaScript.

The site covers writing, homelab notes, read-the-docs references, project logs, and travel - all accessible under a unified search and tag taxonomy.

![Zola Slate Home](static/zola-slate-home.jpeg)

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Static Site Generator | [Zola](https://www.getzola.org/) (Rust) |
| Hosting & CDN | [Cloudflare Pages](https://pages.cloudflare.com/) |
| Search | [Pagefind](https://pagefind.app/) |
| Syntax Highlighting | Zola native (built-in) |
| Diagrams | [Mermaid.js](https://mermaid.js.org/) |
| Math Rendering | [KaTeX](https://katex.org/) |
| OG Image Generation | Python + [Pillow](https://pillow.readthedocs.io/) via `uv` |
| Analytics | [Umami](https://umami.is/) (self-hosted, privacy-first) |
| Theme Lineage | [zola-slate](https://github.com/iPankajKumar93/zola-slate) (my open-source theme) → [mr-karan.dev](https://mrkaran.dev) → [zola-bearblog](https://codeberg.org/alanpearce/zola-bearblog) |

---

## ✨ Features

**🤖 AI Readiness**
- Fully optimized for LLM ingestion and AI search bots (Claude, ChatGPT, Gemini etc.)
- Auto-generated `/llms.txt` index of all site content
- Auto-generated `/llms-full.txt` containing the entire site corpus in clean Markdown
- Hidden HTML directives to route AI scrapers away from HTML and directly to the clean Markdown endpoints

**🧭 Navigation & UX**
- Shell-language nav prefixes (`>`, `./`) matching the site's terminal aesthetic
- Native browser navigation (no SPA routing)
- Responsive sticky Table of Contents (mobile, tablet, desktop)
- Custom interactive tooltips for mouse hover events
- Floating back-to-top button for long reads

**🔍 Content & Discovery**
- Full-text site search powered by Pagefind, with highlighted excerpts (the index loads only when you search, in small chunks)
- Topics taxonomy - unified tag browsing across posts and notes
- AJAX pagination - seamless page turns without full reloads
- Next / Previous post navigation
- Social sharing buttons ("Worth sharing?"), plus the native share sheet where supported
- Related posts by shared tags (`related_posts` in `config.toml`)

**💻 Code & Writing**
- Native diff highlighting support
- Mermaid diagram rendering (auto-detected fenced code blocks; loaded only when a diagram scrolls into view)
- Click-to-zoom `lightbox` images and `gallery` grids
- Click-to-load YouTube embeds (no YouTube requests until play)
- Code copy button with correct handling of soft-wrapped lines
- JetBrains Mono monospace stack for all code surfaces
- Custom icon system for Read Time indicators

**🎨 Design & Theming**
- Stone-palette dark/light color system with WCAG-compliant three-tier text hierarchy
- Light / dark / system theme toggle (follows the OS in system mode) with a View Transitions cross-fade
- Dynamic Open Graph image generation for social sharing
- PWA manifest
- Custom inline SVG icon system using macro

**☁️ Deployment**
- Cloudflare Pages with custom `_headers` for correct CSP and MIME types
- Automated OG image generation in the Pages build pipeline

---

## 💻 Local Development

### 📦 Prerequisites

- [Zola](https://www.getzola.org/documentation/getting-started/installation/)
- [uv](https://github.com/astral-sh/uv) (for OG image generation)
- [Pagefind](https://pagefind.app/) (for the search index; `bin/build.sh` installs the pinned version)
- `make`

### ⚡ Quick Start

```bash
# Clone the repo
git clone https://github.com/iPankajKumar93/zola-slate.git
cd zola-slate

# Serve locally with drafts enabled
zola serve --drafts

# or via make
make preview

# Full build + local server with working site search
make preview-search
```

The site will be available at `http://127.0.0.1:1111`. `zola serve` doesn't build the Pagefind index, so post search only works with `make preview-search`.

### 🖼️ Generating OG Images

OG images are generated automatically during Cloudflare Pages builds. To preview them locally:

```bash
uv run scripts/generate_og_images.py

# or via make
make og-images
```

---

## 📝 Content Authoring

New content is scaffolded via `make` commands that generate Markdown files with pre-populated TOML frontmatter (slug, date, title, description) in the correct directory.

### 🔤 Syntax

```bash
make <type> <Title>[, <Description>]
```

`<Title>` is required. `<Description>` is optional, separated by a comma. No quotes needed.

### 🧾 Commands

| Type | Directory | Command Example |
|---|---|---|
| `post` | `content/posts/` | `make post Setting Up Pi-hole, A guide to a HA Pi-hole cluster` |
| `travel` | `content/travel/` | `make travel My Trip to Tokyo` |
| `rtd` | `content/rtd/` | `make rtd How to configure Nginx, A quick Nginx reference` |

---

## ✍️ Writing Conventions

These are intentional style choices baked into the site's voice:

- **Article signatures:** `Flush!`
- **Footer:** _Crafted with ❤️ by Pankaj Kumar_
- **Nav prefixes:** `>` and `./` (shell-language aesthetic)

> 📖 For a full reference of supported Markdown syntax, formatting elements, and content patterns used across the site, see the **[Post Syntax Guide](https://www.pankaj.xyz/posts/post-syntax-guide/)**.

---

## 🧑‍💻 Code Block Features

### ➕ Diff Highlighting

Zola natively supports diff highlighting in code blocks:

````markdown
```diff
- println("Hello Old World")
+ println("Hello New World")
```
````

### 🧜‍♀️ Mermaid Diagrams

Embed diagrams using a standard fenced code block with `mermaid` as the language identifier. The site auto-detects these, loads the renderer, and outputs interactive SVGs.

````markdown
```mermaid
graph TD;
    A-->B;
    A-->C;
    B-->D;
    C-->D;
```
````

---

## 🗂️ Site Sections

| Section | Path | Description |
|---|---|---|
| Posts | `/posts/` | Long-form articles and technical write-ups |
| Topics | `/topics/` | Global tag taxonomy across all content |
| RTD | `/rtd/` | Read the Docs - quick-reference notes |
| Projects | `/projects/` | Side projects and builds |
| Services | `/services/` | Tools and services I run |
| Travel | `/travel/` | Travel logs |
| Contact | `/contact/` | Get in touch |

---

## 📄 Licenses

This project uses separate licenses for code and content.

| Component | License |
|---|---|
| Source code, templates, scripts | [GNU General Public License v3.0 (GPLv3)](LICENSE) |
| Articles, writing, images | [Creative Commons BY-NC-SA 4.0](LICENSE-CONTENT) |
| Third-party components | [THIRD-PARTY-LICENSES](THIRD-PARTY-LICENSES.md) |

Third-party components and their licenses are fully documented in [THIRD-PARTY-LICENSES](THIRD-PARTY-LICENSES.md). They include:

| Component | Purpose | License |
|---|---|---|
| [Zola](https://www.getzola.org/) | Static site generator | MIT |
| [zola-bearblog](https://codeberg.org/alanpearce/zola-bearblog) | Base theme (via mr-karan.dev) | MIT |
| [Mermaid.js](https://mermaid.js.org/) | Diagram rendering | MIT |
| [KaTeX](https://katex.org/) | Math rendering | MIT |
| [Pagefind](https://pagefind.app/) | Site search | MIT |
| [Geist](https://vercel.com/font) | Primary sans-serif font | OFL 1.1 |
| [Instrument Serif](https://github.com/Instrument/instrument-sans) | Typography accent font | OFL 1.1 |
| [JetBrains Mono](https://www.jetbrains.com/lp/mono/) | Monospace / code font | OFL 1.1 |
| [Pillow](https://python-pillow.org/) | OG image generation | HPND |
| [Requests](https://requests.readthedocs.io/) | GitHub API data fetching | Apache 2.0 |

---

<div align="center">

Crafted with ❤️ by [Pankaj Kumar](https://pankaj.xyz)

</div>
