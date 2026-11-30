---
name: accessibility
description: "Use when checking, adding, or fixing accessibility features. Covers WCAG AA compliance, ARIA patterns, color contrast, focus management, reduced motion, semantic HTML, and touch targets."
---

# Accessibility (a11y)

## When to Use

- Adding or modifying interactive UI elements (buttons, toggles, modals)
- Changing colors or themes
- Reviewing focus states or keyboard navigation
- Checking contrast ratios
- Adding ARIA attributes
- Verifying touch target sizes on mobile
- Reviewing `prefers-reduced-motion` behavior

## WCAG AA Requirements

This site targets **WCAG 2.1 Level AA** compliance.

### Color Contrast

| Element | Minimum ratio | Standard |
|---|---|---|
| Body text (`--color-text` on `--color-bg`) | 4.5:1 | AA normal text |
| Secondary text (`--color-text-secondary` on `--color-bg`) | 4.5:1 | AA normal text |
| Muted text (`--color-text-muted` on `--color-bg`) | 4.5:1 | AA normal text |
| Headings (large text ≥ 18pt / 24px or ≥ 14pt / 18.66px bold) | 3.0:1 | AA large text |
| UI components (borders, icons, focus rings) | 3.0:1 | AA UI |
| Links (`--color-link` on `--color-bg`) | 4.5:1 | AA normal text |

**Both themes must pass**: Check `:root` (light) AND `:root[data-theme="dark"]`.

### How to verify contrast

Use the formula or an online tool (e.g., WebAIM Contrast Checker). The token values are in `static/styles/main.css` under `@layer tokens`.

**Light theme key pairs to check**:
- `#292524` on `#FAFAF9` (text on bg) → 15.4:1 ✅
- `#57534E` on `#FAFAF9` (secondary on bg) → 7.1:1 ✅
- `#706A65` on `#FAFAF9` (muted on bg) → 4.8:1 ✅
- `#2870C2` on `#FAFAF9` (link on bg) → 5.0:1 ✅

**Dark theme key pairs to check**:
- `#E7E5E4` on `#0C0A09` (text on bg) → 16.6:1 ✅
- `#A8A29E` on `#0C0A09` (secondary on bg) → 8.6:1 ✅
- `#8A837E` on `#0C0A09` (muted on bg) → 5.5:1 ✅
- `#4D9FFF` on `#0C0A09` (link on bg) → 6.3:1 ✅

### After changing any color token

1. Recalculate contrast ratios for all pairings above
2. Check in both light and dark themes
3. Report exact ratios in your summary

## Semantic HTML

### Required landmarks

Every page must include these semantic landmarks (defined in `templates/base.html`):

| Landmark | Element | Purpose |
|---|---|---|
| Banner | `<header>` | Site header with navigation |
| Navigation | `<nav>` | Primary navigation menu |
| Main | `<main>` | Primary page content |
| Content | `<article>` | Individual article (on post pages) |
| Footer | `<footer>` | Site footer |

### Element selection rules

| Purpose | Correct element | Wrong element |
|---|---|---|
| Navigation link | `<a href="...">` | `<button>`, `<div onclick>` |
| Action / toggle | `<button>` | `<a href="#">`, `<div onclick>` |
| Heading hierarchy | `<h1>` → `<h2>` → `<h3>` | Skipping levels, `<div class="heading">` |
| Emphasis | `<strong>`, `<em>` | `<b>`, `<i>` (purely for styling) |
| List of items | `<ul>`, `<ol>` | `<div>` with manual bullets |

## ARIA Patterns

### Current ARIA usage in this site

| Component | ARIA attributes | File |
|---|---|---|
| Icon SVGs | `aria-hidden="true"` | `templates/components/icons.html` |
| Theme toggle | `aria-label="Toggle theme"` | `templates/base.html` |
| Search modal | `role` on dialog elements | `templates/base.html` |
| Social links | `aria-label="GitHub"` etc. | `templates/base.html` |
| Back-to-top | `aria-label="Back to Top"` | `templates/base.html` |
| Nav menu (mobile) | `aria-label` on mobile close | `templates/base.html` |
| Screen-reader text | `.sr-only` class | `static/styles/main.css` |

### Rules for ARIA

1. **First rule of ARIA**: Don't use ARIA if native HTML semantics suffice
2. Every interactive element MUST have an accessible name (visible text, `aria-label`, or `aria-labelledby`)
3. Decorative icons MUST have `aria-hidden="true"` (already set in `icons.html`)
4. `role` overrides native semantics — use sparingly and correctly

## Focus Management

### Focus visibility

```css
/* Pattern used in this site */
:focus-visible {
    outline: 2px solid var(--color-accent);
    outline-offset: 2px;
}
```

**Rules**:
- Never remove `:focus-visible` outlines (`outline: none` is banned except when replacing with an equivalent visible indicator)
- Focus indicators must have 3:1 contrast against adjacent colors (WCAG 2.1 AA)
- Modal/dialog opening must trap focus inside; closing must return focus to the trigger element

### Keyboard navigation

All interactive elements must be reachable and operable via keyboard:
- `Tab` / `Shift+Tab` for sequential navigation
- `Enter` / `Space` for activation
- `Escape` to close modals/menus
- Arrow keys for custom widgets (tabs, menus)

## Reduced Motion

```css
@media (prefers-reduced-motion: reduce) {
    /* Disable animations and transitions */
    animation: none !important;
    transition: none !important;
}
```

**Current coverage** in `static/styles/main.css`:
- Main content `fadeInUp` animation is disabled
- Code block expand/collapse animations are disabled

**Rules**:
- Every `animation` and `transition` on the site MUST have a `prefers-reduced-motion: reduce` override
- `scroll-behavior: smooth` should be overridden to `auto`
- Do NOT use `prefers-reduced-motion: no-preference` as the motion trigger — use it as the default and reduce on `reduce`

## Touch Targets

**Minimum size**: 44×44px for all interactive elements on mobile (`<= 1024.98px`).

**Current enforcement** in `static/styles/main.css` under `@media screen and (max-width: 1024.98px)`:

```css
.copy-url-btn,
.filter-clear,
.topic-pill {
    min-height: 44px;
    min-width: 44px;
}
```

**Elements to verify** when adding new interactive components:
- Buttons, links, toggles, form inputs
- Tag pills, filter chips
- Icon-only buttons (social links, theme toggle)
- Mobile nav items

## Images

### Alt text rules

| Image type | Alt text |
|---|---|
| Informative image | Describe the content: `alt="Screenshot of the dashboard"` |
| Decorative image | Empty alt: `alt=""` (or use CSS `background-image`) |
| Icon with text label | `aria-hidden="true"` on the icon (text provides the name) |
| Icon-only button | `aria-label` on the button, `aria-hidden="true"` on the icon |
| Complex diagram | `alt` with brief description + link to full text description |

### Image attributes

All `<img>` tags in templates must include:
- `alt` — always (even if empty for decorative)
- `width` and `height` — explicit dimensions to prevent layout shift (CLS)
- `decoding="async"` — non-blocking decode
- `loading="lazy"` — for below-fold images

## Verification Checklist

When adding or modifying UI:

- [ ] Color contrast passes AA for both themes (4.5:1 text, 3.0:1 UI)
- [ ] All interactive elements have accessible names
- [ ] Focus is visible on all interactive elements (`:focus-visible`)
- [ ] Keyboard navigation works (Tab, Enter, Escape)
- [ ] Touch targets >= 44×44px on mobile
- [ ] `prefers-reduced-motion` respected for all animations
- [ ] Images have meaningful `alt` text
- [ ] Heading hierarchy is sequential (no skipped levels)
- [ ] No `<b>`/`<i>` used for styling (use `<strong>`/`<em>` or CSS)
- [ ] `aria-hidden="true"` on decorative icons
