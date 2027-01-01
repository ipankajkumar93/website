// ── Helpers ──────────────────────────────────────────────────────────

// ── Theme Toggle ────────────────────────────────────────────────────
// main.js loads synchronously at the end of <body>, so the DOM is ready.
// theme.js has already set data-theme (resolved) and data-theme-pref
// ("light" | "dark" | "system"). The button cycles light → dark → system.
const themeToggle = document.querySelector('.theme-toggle');

if (themeToggle) {
    const root = document.documentElement;
    const systemQuery = window.matchMedia('(prefers-color-scheme: light)');
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const THEME_COLORS = { dark: '#0C0A09', light: '#FAF9F7' };
    const NEXT_PREF = { light: 'dark', dark: 'system', system: 'light' };
    const PREF_LABELS = { light: 'Light', dark: 'Dark', system: 'System' };

    const getPref = () => {
        const pref = root.getAttribute('data-theme-pref');
        return pref === 'light' || pref === 'dark' ? pref : 'system';
    };
    const resolve = (pref) => (pref === 'system' ? (systemQuery.matches ? 'light' : 'dark') : pref);

    const updateLabel = (pref) => {
        const label = `Theme: ${PREF_LABELS[pref]} (switch to ${PREF_LABELS[NEXT_PREF[pref]]})`;
        themeToggle.setAttribute(themeToggle.hasAttribute('data-title') ? 'data-title' : 'title', label);
        themeToggle.setAttribute('aria-label', label);
        const activeTooltip = document.querySelector('.custom-tooltip.visible');
        if (activeTooltip?.textContent.startsWith('Theme')) activeTooltip.textContent = label;
    };

    // Apply a preference: resolved theme, browser chrome color, favicons.
    const applyTheme = (pref) => {
        const theme = resolve(pref);
        root.setAttribute('data-theme', theme);
        root.setAttribute('data-theme-pref', pref);

        // For an explicit choice, force both media-scoped theme-color tags to
        // that color; for "system", restore each tag to its own scheme.
        document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
            const metaScheme = meta.media?.includes('dark') ? 'dark' : 'light';
            meta.content = THEME_COLORS[pref === 'system' ? metaScheme : theme];
        });

        const svgFavicon = document.getElementById('svg-favicon');
        if (svgFavicon) {
            svgFavicon.href = theme === 'dark' ? (svgFavicon.dataset.darkHref || '/favicon-light.svg') : (svgFavicon.dataset.lightHref || '/favicon-light.svg');
        }
        const icoFavicon = document.getElementById('ico-favicon');
        if (icoFavicon) {
            icoFavicon.href = theme === 'dark' ? (icoFavicon.dataset.darkHref || '/favicon-light.ico') : (icoFavicon.dataset.lightHref || '/favicon-light.ico');
        }
        updateLabel(pref);
    };

    // Animate a theme change: View Transitions where supported, otherwise
    // the opt-in .theme-transition color fade. Reduced motion: instant.
    const changeTheme = (pref) => {
        const willChange = resolve(pref) !== root.getAttribute('data-theme');
        if (!willChange || reducedMotionQuery.matches) {
            applyTheme(pref);
            return;
        }
        if (typeof document.startViewTransition === 'function') {
            document.startViewTransition(() => applyTheme(pref));
            return;
        }
        document.body.classList.add('theme-transition');
        // Force a reflow so transition styles are committed before the
        // color variables flip (otherwise some elements snap).
        void document.body.offsetHeight;
        applyTheme(pref);
        setTimeout(() => document.body.classList.remove('theme-transition'), 500);
    };

    applyTheme(getPref());

    themeToggle.addEventListener('click', () => {
        const pref = NEXT_PREF[getPref()];
        try {
            if (pref === 'system') {
                localStorage.removeItem('theme');
            } else {
                localStorage.setItem('theme', pref);
            }
        } catch (e) {}
        changeTheme(pref);
    });

    // Follow live OS theme changes while in "system" mode.
    systemQuery.addEventListener('change', () => {
        if (getPref() === 'system') changeTheme('system');
    });
}

// ── Footer Year ─────────────────────────────────────────────────────
// The template renders the build year as a no-JS fallback; move it forward
// to the visitor's current year so the site needn't be redeployed each January.
const footerYear = document.querySelector('.current-year');
if (footerYear) {
    const year = new Date().getFullYear();
    if (year > Number(footerYear.textContent)) footerYear.textContent = year;
}

// ── DOM-dependent functionality ───────────────────────────────────────
document.addEventListener('DOMContentLoaded', function () {

    // ── Focus Trap Helper ─────────────────────────────────────────────
    function createFocusTrap(element) {
        element.addEventListener('keydown', function (e) {
            if (e.key === 'Tab') {
                const focusable = Array.from(
                    element.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])')
                ).filter(el => !el.closest('[aria-hidden="true"]') && el.offsetWidth > 0);

                if (focusable.length === 0) return;

                const first = focusable[0];
                const last = focusable[focusable.length - 1];

                if (e.shiftKey) {
                    if (document.activeElement === first || document.activeElement === element) {
                        e.preventDefault();
                        last.focus();
                    }
                } else {
                    if (document.activeElement === last) {
                        e.preventDefault();
                        first.focus();
                    }
                }
            }
        });
    }

    // ── Lightbox ──────────────────────────────────────────────────────
    const lightboxModal = document.createElement('dialog');
    lightboxModal.className = 'lightbox-modal';
    const lightboxCloseBtn = document.createElement('button');
    lightboxCloseBtn.className = 'lightbox-close';
    lightboxCloseBtn.setAttribute('aria-label', 'Close lightbox');
    lightboxCloseBtn.textContent = '\u00D7';
    const lightboxImg = document.createElement('img');
    lightboxImg.src = '';
    lightboxImg.alt = '';
    lightboxModal.replaceChildren(lightboxCloseBtn, lightboxImg);
    document.body.appendChild(lightboxModal);

    createFocusTrap(lightboxModal);

    document.querySelectorAll('a.lightbox-thumbnail').forEach(link => {
        link.addEventListener('click', function (e) {
            e.preventDefault();
            lightboxImg.src = this.getAttribute('href');
            lightboxImg.alt = this.querySelector('img')?.getAttribute('alt') || '';
            if (typeof lightboxModal.showModal === 'function') {
                if (!lightboxModal.open) lightboxModal.showModal();
            }
            lightboxModal.classList.add('active');
            document.body.classList.add('no-scroll');
            lightboxCloseBtn.focus();
        });
    });

    lightboxModal.addEventListener('click', function (e) {
        if (e.target === lightboxModal || e.target === lightboxCloseBtn) {
            closeLightbox();
        }
    });

    lightboxModal.addEventListener('cancel', function (e) {
        e.preventDefault();
        closeLightbox();
    });

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && (lightboxModal.open || lightboxModal.classList.contains('active'))) {
            closeLightbox();
        }
    });

    function closeLightbox() {
        lightboxModal.classList.remove('active');
        if (typeof lightboxModal.close === 'function' && lightboxModal.open) {
            lightboxModal.close();
        }
        document.body.classList.remove('no-scroll');
    }

    // ── Mobile Menu ───────────────────────────────────────────────────
    const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
    const mobileCloseBtn = document.querySelector('.mobile-close-btn');
    const navItems = document.querySelector('.nav-items');
    const mobileBackdrop = document.querySelector('.mobile-menu-backdrop');

    if (mobileMenuBtn) {
        mobileMenuBtn.setAttribute('aria-expanded', 'false');
        mobileMenuBtn.addEventListener('click', openMobileMenu);
        mobileCloseBtn.addEventListener('click', closeMobileMenu);
        mobileBackdrop.addEventListener('click', closeMobileMenu);

        createFocusTrap(navItems);

        document.addEventListener('keydown', function (e) {
            const searchModal = document.getElementById('search-modal');
            const isSearchActive = searchModal && (searchModal.open || searchModal.classList.contains('active'));
            
            if (e.key === 'Escape' && navItems.classList.contains('active') && !isSearchActive) {
                closeMobileMenu();
                mobileMenuBtn.focus();
            }
        });

    }

    function openMobileMenu() {
        navItems.classList.add('active');
        mobileBackdrop.classList.add('active');
        document.body.classList.add('no-scroll');
        mobileMenuBtn.setAttribute('aria-expanded', 'true');
        mobileCloseBtn.focus();
    }

    function closeMobileMenu() {
        navItems.classList.remove('active');
        mobileBackdrop.classList.remove('active');
        document.body.classList.remove('no-scroll');
        mobileMenuBtn.setAttribute('aria-expanded', 'false');
    }

    // ── Back to Top ───────────────────────────────────────────────────
    const backToTop = document.getElementById('back-to-top');

    if (backToTop) {
        // RAF-throttled scroll listener - maintains accurate scroll percentage calculation
        let scrollTicking = false;
        window.addEventListener('scroll', function () {
            if (!scrollTicking) {
                requestAnimationFrame(function () {
                    const scrollY = window.scrollY;
                    backToTop.classList.toggle('visible', scrollY > 100);

                    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
                    let scrollProgress = 0;
                    if (docHeight > 0) {
                        // Snap to 100% if we are within 2px of the bottom to fix sub-pixel gaps
                        scrollProgress = (scrollY >= docHeight - 2) ? 100 : Math.min((scrollY / docHeight) * 100, 100);
                    }
                    backToTop.style.setProperty('--scroll-progress', scrollProgress + '%');

                    scrollTicking = false;
                });
                scrollTicking = true;
            }
        }, { passive: true });

        backToTop.addEventListener('click', function () {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }

    // ── Responsive Tables ─────────────────────────────────────────────
    // Wraps tables in a scrollable container; uses a CSS class (not inline
    // style) to suppress the table's own bottom margin inside the wrapper.
    document.querySelectorAll('table').forEach(table => {
        const wrapper = document.createElement('div');
        wrapper.className = 'table-responsive-wrapper';
        table.classList.add('in-wrapper');
        table.parentNode.insertBefore(wrapper, table);
        wrapper.appendChild(table);
    });

    const copyTemplate = document.getElementById('icon-copy');
    const checkTemplate = document.getElementById('icon-check');

    // ── Code Block Copy Button ────────────────────────────────────────
    document.querySelectorAll('pre').forEach(block => {
        if (block.querySelector('.copy-code-btn') || !block.querySelector('code')) return;

        const button = document.createElement('button');
        button.className = 'copy-code-btn';
        button.setAttribute('aria-label', 'Copy code');
        button.setAttribute('title', 'Copy to clipboard');
        if (copyTemplate) {
            button.appendChild(copyTemplate.content.cloneNode(true));
        }

        button.addEventListener('click', () => {
            const code = block.querySelector('code');
            if (!code) return;

            const textToCopy = code.textContent.trimEnd();

            const showSuccess = () => {
                if (checkTemplate) {
                    button.replaceChildren(checkTemplate.content.cloneNode(true));
                } else {
                    button.replaceChildren();
                }
                button.classList.add('copied');

                setTimeout(() => {
                    if (copyTemplate) {
                        button.replaceChildren(copyTemplate.content.cloneNode(true));
                    } else {
                        button.replaceChildren();
                    }
                    button.classList.remove('copied');
                }, 2000);
            };

            if (navigator.clipboard && window.isSecureContext) {
                navigator.clipboard.writeText(textToCopy).then(showSuccess).catch(err => {
                    console.error('Failed to copy text: ', err);
                });
            } else {
                console.warn('Clipboard API unavailable');
            }
        });

        block.appendChild(button);
    });

    // ── Code Block Copy-Event Interceptor ─────────────────────────────
    // CSS `white-space: pre-wrap` makes long lines wrap visually, but the
    // browser would normally insert \n at each visual break when the user
    // copies selected text. The handler below intercepts the native `copy`
    // event and writes the original unwrapped text to the clipboard instead,
    // so code executes correctly after pasting.
    document.addEventListener('copy', function (e) {
        const selection = window.getSelection();
        if (!selection || selection.isCollapsed) return;

        const range = selection.getRangeAt(0);
        const codeEl = range.commonAncestorContainer.nodeType === 1
            ? range.commonAncestorContainer.closest('pre code')
            : range.commonAncestorContainer.parentElement?.closest('pre code');
        if (!codeEl || !codeEl.contains(range.commonAncestorContainer)) return;

        // Only intercept if the code block is actively being soft-wrapped
        if (!codeEl.closest('.wrap-code')) return;

        const fragment = range.cloneContents();
        const tmp = document.createElement('div');
        tmp.appendChild(fragment);

        e.clipboardData.setData('text/plain', tmp.textContent);
        e.preventDefault();
    });

    // ── AJAX Pagination ───────────────────────────────────────────────
    let currentPageController = null;

    async function loadPage(url, isPopState = false) {
        const container = document.getElementById('pagination-container');
        if (!container) return;

        // Cancel any in-flight request to prevent race conditions
        if (currentPageController) {
            currentPageController.abort();
        }
        currentPageController = new AbortController();

        container.classList.add('loading');

        let isTimeout = false;
        try {
            const timeoutId = setTimeout(() => {
                isTimeout = true;
                if (currentPageController) currentPageController.abort();
            }, 15000);

            const response = await fetch(url, { signal: currentPageController.signal });
            clearTimeout(timeoutId);

            if (!response.ok) throw new Error('Network response was not ok');

            const text = await response.text();
            const parser = new DOMParser();
            const doc = parser.parseFromString(text, 'text/html');

            const newContainer = doc.getElementById('pagination-container');
            if (newContainer) {
                const importedNodes = Array.from(newContainer.childNodes).map(n => document.importNode(n, true));
                container.replaceChildren(...importedNodes);

                if (doc.title) {
                    document.title = doc.title;
                }

                if (!isPopState) {
                    window.history.pushState({ path: url }, '', url);
                    // Umami intercepts history.pushState natively - no manual track() needed
                }


                // Scroll to absolute top of the page
                window.scrollTo({ top: 0, behavior: 'smooth' });

            }
        } catch (error) {
            if (error.name === 'AbortError' && !isTimeout) return; // Intentional cancellation - do nothing
            console.error('Pagination fetch error:', error);
            window.location.href = url; // Fallback to full navigation
        } finally {
            container.classList.remove('loading');
            currentPageController = null;
        }
    }

    function initAjaxPagination() {
        const container = document.getElementById('pagination-container');
        if (!container) return;

        container.addEventListener('click', function (e) {
            const link = e.target.closest('a');
            if (!link || !link.href || link.classList.contains('disabled') || !link.closest('.pagination')) return;

            const url = new URL(link.href);
            if (url.origin !== window.location.origin) return;

            e.preventDefault();
            loadPage(url.href);
        });
    }

    // Handle back/forward buttons
    window.addEventListener('popstate', function (e) {
        if (e.state && e.state.path) {
            loadPage(e.state.path, true);
        } else {
            loadPage(window.location.href, true);
        }
    });

    // Initialize pagination if the container exists
    if (document.getElementById('pagination-container')) {
        window.history.replaceState({ path: window.location.href }, '', window.location.href);
        initAjaxPagination();
    }

    // TOC Sticky Observer & Toggle Logic
    const tocSentinel = document.getElementById('toc-sentinel');
    const toc = document.querySelector('.toc');
    if (toc) {
        if (tocSentinel) {
            let tocObserver;
            function initTocObserver() {
                if (tocObserver) {
                    tocObserver.disconnect();
                }
                
                const topStr = window.getComputedStyle(toc).top;
                const topVal = parseFloat(topStr) || 0;
                const rootMarginTop = Math.max(0, Math.ceil(topVal) + 1);
                
                tocObserver = new IntersectionObserver((entries) => {
                    if (entries[0].boundingClientRect.top <= topVal + 1) {
                        toc.classList.add('is-stuck');
                    } else {
                        toc.classList.remove('is-stuck');
                    }
                }, {
                    rootMargin: `-${rootMarginTop}px 0px 0px 0px`,
                    threshold: 0
                });
                tocObserver.observe(tocSentinel);
            }
            
            initTocObserver();
            
            let resizeTimer;
            window.addEventListener('resize', () => {
                clearTimeout(resizeTimer);
                resizeTimer = setTimeout(initTocObserver, 100);
            }, { passive: true });
        }

        const tocTitle = toc.querySelector('.toc-title');
        const tocInner = toc.querySelector('.toc-inner');
        if (tocTitle) {
            tocTitle.addEventListener('click', (e) => {
                e.stopPropagation();
                toc.classList.toggle('is-open');
            });
        }

        // Close TOC on outside click or when clicking a link inside
        document.addEventListener('click', (e) => {
            if (toc.classList.contains('is-open')) {
                if (!toc.contains(e.target) || e.target.closest('a')) {
                    toc.classList.remove('is-open');
                }
            }
        });

        // ScrollSpy - TOC Active Link Highlighting
        const tocLinks = Array.from(toc.querySelectorAll('a'));
        const headings = tocLinks
            .map(link => document.getElementById(link.hash.substring(1)))
            .filter(h => h);

        if (headings.length > 0) {
            let activeHeadingId = null;

            const updateActiveLink = (current) => {
                if (current !== activeHeadingId) {
                    activeHeadingId = current;
                    tocLinks.forEach(link => {
                        if (link.hash === '#' + current) {
                            link.classList.add('active');
                        } else {
                            link.classList.remove('active');
                        }
                    });
                }
            };

            const observer = new IntersectionObserver((entries) => {
                // Find the visible heading that is highest on the screen
                let topMostIntersecting = null;
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        if (!topMostIntersecting || entry.boundingClientRect.top < topMostIntersecting.boundingClientRect.top) {
                            topMostIntersecting = entry;
                        }
                    }
                });

                if (topMostIntersecting) {
                    updateActiveLink(topMostIntersecting.target.id);
                }
            }, { rootMargin: '-10% 0px -70% 0px', threshold: 0 });

            headings.forEach(h => observer.observe(h));

            // Fallback to first heading if at the very top initially
            if (!activeHeadingId && headings.length > 0) {
                updateActiveLink(headings[0].id);
            }
        }
    }

    // ── Taxonomy Filter Logic ─────────────────────────────────────────
    const filterClear = document.getElementById('filter-clear');
    if (filterClear && new URLSearchParams(window.location.search).get('view') === 'topics') {
        const topicsUrl = filterClear.getAttribute('data-topics-url');
        if (topicsUrl) {
            filterClear.href = topicsUrl;
        }
        document.body.classList.add('show-unified-taxonomy');
    }

    // ── Logo Typing Animation ─────────────────────────────────────────
    const logo = document.getElementById('logo-text');
    const titleLink = logo ? logo.closest('.title') : null;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (logo && titleLink && !prefersReducedMotion) {
        const title = logo.dataset.title || '';
        const brand = logo.dataset.brand || '';

        if (title !== brand) {
            // Reserve max horizontal space by setting min-width on the parent link
            const currentWidth = titleLink.getBoundingClientRect().width;
            logo.textContent = brand || '\u200B';
            const brandWidth = titleLink.getBoundingClientRect().width;
            logo.textContent = title || '\u200B'; // Reset

            titleLink.style.setProperty('--title-min-width', `${Math.max(currentWidth, brandWidth)}px`);

            const INITIAL_DELAY  = 2500;  // ms before animation starts
            const DELETE_BASE    = 85;    // ms per char (base, fastest)
            const DELETE_ACCEL   = 12;    // ms acceleration per char (gets faster)
            const TYPE_BASE      = 60;    // ms per char (base, fastest)
            const TYPE_DECEL     = 14;    // ms deceleration per char (slows down)
            const PAUSE_BETWEEN  = 400;   // ms pause between delete and type

            function scheduleChars(text, isDeleting, onDone) {
                let index = isDeleting ? text.length : 0;
                let lastTime = 0;

                function step(timestamp) {
                    if (!lastTime) { lastTime = timestamp; }
                    const charIndex = isDeleting ? text.length - index : index;
                    // Deletion accelerates; typing decelerates
                    const delay = isDeleting
                        ? Math.max(DELETE_BASE - charIndex * DELETE_ACCEL, 35)
                        : TYPE_BASE + charIndex * TYPE_DECEL;

                    if (timestamp - lastTime >= delay) {
                        lastTime = timestamp;
                        if (isDeleting) {
                            index--;
                            const slice = text.slice(0, index);
                            logo.textContent = slice.length === 0 ? '\u200B' : slice;
                        } else {
                            index++;
                            logo.textContent = text.slice(0, index);
                        }
                    }

                    const done = isDeleting ? index <= 0 : index >= text.length;
                    if (!done) {
                        requestAnimationFrame(step);
                    } else {
                        onDone();
                    }
                }
                requestAnimationFrame(step);
            }

            setTimeout(() => {
                // Phase 1: Delete the title
                scheduleChars(title, true, () => {
                    if (brand.length === 0) return;
                    // Phase 2: Pause briefly
                    setTimeout(() => {
                        // Phase 3: Type the brand
                        scheduleChars(brand, false, () => {});
                    }, PAUSE_BETWEEN);
                });
            }, INITIAL_DELAY);
        }
    }

    // Custom heading copy links (placed at the front)
    const headings = document.querySelectorAll('.post-content h2');
    headings.forEach(heading => {
        if (!heading.id) return;
        
        const copyBtn = document.createElement('a');
        copyBtn.className = 'heading-copy-link';
        copyBtn.href = '#' + heading.id;
        copyBtn.setAttribute('aria-label', 'Copy link to this section');
        copyBtn.title = 'Copy link';
        
        // Use the feather anchor/link icon
        if (copyTemplate) {
            const clone = copyTemplate.content.cloneNode(true);
            // Replace the copy icon with an anchor icon for headings
            const svg = clone.querySelector('svg');
            if (svg) {
                const svgNs = 'http://www.w3.org/2000/svg';
                const p1 = document.createElementNS(svgNs, 'path');
                p1.setAttribute('d', 'M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71');
                const p2 = document.createElementNS(svgNs, 'path');
                p2.setAttribute('d', 'M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71');
                svg.replaceChildren(p1, p2);
            }
            copyBtn.appendChild(clone);
        }
        
        copyBtn.addEventListener('click', (e) => {
            e.preventDefault();
            const url = window.location.origin + window.location.pathname + '#' + heading.id;
            navigator.clipboard.writeText(url).then(() => {
                const originalNodes = Array.from(copyBtn.childNodes).map(n => n.cloneNode(true));
                copyBtn.replaceChildren(...(checkTemplate ? [checkTemplate.content.cloneNode(true)] : []));
                copyBtn.classList.add('copied');
                setTimeout(() => {
                    copyBtn.replaceChildren(...originalNodes.map(n => n.cloneNode(true)));
                    copyBtn.classList.remove('copied');
                }, 2000);
            });
            history.pushState(null, null, '#' + heading.id);
            // Don't scroll since they just wanted to copy it, but update hash
        });
        
        // Insert it at the very beginning of the heading
        heading.insertBefore(copyBtn, heading.firstChild);
    });

    // ── YouTube Facade ────────────────────────────────────────────────
    // Swap the click-to-load placeholder for the privacy-enhanced iframe.
    document.addEventListener('click', (e) => {
        const facade = e.target.closest('.youtube-facade');
        if (!facade) return;
        const id = facade.dataset.youtubeId ?? '';
        if (!/^[\w-]{6,20}$/.test(id)) return; // unexpected id: follow the plain link instead
        e.preventDefault();
        const iframe = document.createElement('iframe');
        iframe.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`;
        iframe.title = facade.dataset.youtubeTitle || 'YouTube video';
        iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
        iframe.allowFullscreen = true;
        facade.replaceWith(iframe);
        iframe.focus();
    });

    // ── Native Web Share ──────────────────────────────────────────────
    // Revealed only where navigator.share exists; the per-network buttons
    // stay as the fallback everywhere else.
    const nativeShare = document.querySelector('.share-native');
    if (nativeShare && typeof navigator.share === 'function') {
        nativeShare.hidden = false;
        nativeShare.addEventListener('click', async () => {
            const shareData = {
                title: nativeShare.dataset.shareTitle || document.title,
                url: nativeShare.dataset.shareUrl || window.location.href,
            };
            if (navigator.canShare && !navigator.canShare(shareData)) return;
            try {
                await navigator.share(shareData);
            } catch (err) {
                if (err.name !== 'AbortError') console.error('Share failed:', err);
            }
        });
    }

    // Copy link logic for social share and article title
    const copyLinks = document.querySelectorAll('#social-copy-link, #title-copy-link');
    copyLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const url = link.getAttribute('data-url') || window.location.href;
            navigator.clipboard.writeText(url).then(() => {
                const originalNodes = Array.from(link.childNodes).map(n => n.cloneNode(true));
                const nextNodes = checkTemplate ? [checkTemplate.content.cloneNode(true)] : [];
                if (link.id === 'title-copy-link') {
                    const span = document.createElement('span');
                    span.textContent = 'COPIED';
                    nextNodes.push(span);
                }
                link.replaceChildren(...nextNodes);
                link.classList.add('copied');
                setTimeout(() => {
                    link.replaceChildren(...originalNodes.map(n => n.cloneNode(true)));
                    link.classList.remove('copied');
                }, 2000);
            });
        });
    });

    // ── Footnotes Accessibility & Tooltip Text ────────────────────────
    document.querySelectorAll('.footnotes-list a').forEach(link => {
        if (!link.hasAttribute('aria-label') && !link.hasAttribute('title')) {
            link.setAttribute('aria-label', 'Return to text');
        }
    });

    document.querySelectorAll('.footnote-reference a').forEach(link => {
        if (!link.hasAttribute('aria-label') && !link.hasAttribute('title')) {
            link.setAttribute('aria-label', 'Jump to footnote');
        }
    });

    // ── Custom Tooltip ────────────────────────────────────────────────
    const tooltipEl = document.createElement('div');
    tooltipEl.className = 'custom-tooltip';
    document.body.appendChild(tooltipEl);

    const tooltipSelectors = [
        '.copy-url-btn',
        '.heading-copy-link',
        '.share-icon',
        '.social-icon',
        '.back-to-top',
        '.search-btn',
        '.theme-toggle',
        '.copy-code-btn',
        '.footnotes-list a',
        '.footnote-reference a',
        '.mobile-menu-btn',
        '.mobile-close-btn',
        '.search-close',
        '.upvote-button',
        '.footer-license-icons'
    ].join(', ');

    const getTooltipText = (target) => {
        let text = target.getAttribute('title');
        if (text) {
            target.setAttribute('data-title', text);
            target.removeAttribute('title');
            return text;
        }
        return target.getAttribute('data-title') || target.getAttribute('aria-label');
    };

    document.addEventListener('pointerover', function(e) {
        // Only show for mouse interactions (ignore touch)
        if (e.pointerType !== 'mouse') return;

        const target = e.target.closest(tooltipSelectors);
        if (!target) return;
        
        // Prevent flickering when moving between target and its children
        if (e.relatedTarget && target.contains(e.relatedTarget)) return;

        const parentDialog = target.closest('dialog');
        const container = parentDialog || document.body;
        if (tooltipEl.parentNode !== container) {
            container.appendChild(tooltipEl);
        }

        const text = getTooltipText(target);
        if (!text) return;

        tooltipEl.textContent = text;
        tooltipEl.classList.add('visible');

        const rect = target.getBoundingClientRect();
        const margin = 8;
        let top = rect.top - tooltipEl.offsetHeight - margin;
        const halfWidth = tooltipEl.offsetWidth / 2;
        let left = rect.left + (rect.width / 2) - halfWidth;
        
        // Vertical bounds check: if it goes off the top, place it below
        if (top < margin) {
            top = rect.bottom + margin;
        }
        
        // Horizontal bounds check: ensure it doesn't go off the sides
        const maxLeft = window.innerWidth - tooltipEl.offsetWidth - margin;
        
        if (left < margin) {
            tooltipEl.style.setProperty('--tooltip-left', `${margin}px`);
            tooltipEl.style.setProperty('--tooltip-right', 'auto');
        } else if (left > maxLeft) {
            // Force it to stay on screen by anchoring to the right edge
            tooltipEl.style.setProperty('--tooltip-left', 'auto');
            tooltipEl.style.setProperty('--tooltip-right', `${margin}px`);
        } else {
            tooltipEl.style.setProperty('--tooltip-left', `${left}px`);
            tooltipEl.style.setProperty('--tooltip-right', 'auto');
        }

        tooltipEl.style.setProperty('--tooltip-top', `${top}px`);
    });

    document.addEventListener('pointerout', function(e) {
        if (e.pointerType !== 'mouse') return;
        
        const target = e.target.closest(tooltipSelectors);
        if (target) {
            // Prevent hiding when moving into a child element
            if (e.relatedTarget && target.contains(e.relatedTarget)) return;
            tooltipEl.classList.remove('visible');
        }
    });

    window.addEventListener('scroll', () => tooltipEl.classList.remove('visible'), { passive: true });
    document.addEventListener('click', (e) => {
        if (!e.target.closest(tooltipSelectors)) {
            tooltipEl.classList.remove('visible');
        }
    });
});
