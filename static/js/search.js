// ── Search ─────────────────────────────────────────────────────────
(function () {
    const searchBtns = document.querySelectorAll('.search-btn');
    const searchModal = document.getElementById('search-modal');
    const searchInput = document.getElementById('search-input');
    const searchResults = document.getElementById('search-results');
    const searchClose = document.querySelector('.search-close');
    const searchBackdrop = document.querySelector('.search-modal-backdrop');
    const config = document.currentScript?.dataset ?? {};
    const searchDataUrl = config.searchData;
    const pagefindUrl = config.pagefind;
    // Path prefix for result URLs when the site lives under a subpath.
    const siteBasePath = config.baseUrl ? new URL(config.baseUrl, window.location.href).pathname : '/';

    if (searchBtns.length === 0 || !searchModal || !searchDataUrl) return;

    // Projects / services / menu data, fetched once from /search-data.json
    // (templates/search-data.html) instead of being inlined in every page.
    let projectData = [];
    let servicesData = [];
    let menuData = [];
    let projectsMenuName = 'Projects';
    let servicesMenuName = 'Services';
    let categoryOrder = ['Other'];
    let searchDataPromise = null;

    function applySearchData(data) {
        projectData = data.projects ?? [];
        servicesData = data.services ?? [];
        menuData = data.menu ?? [];
        categoryOrder = [];
        menuData.forEach(item => {
            categoryOrder.push(item.name);
            if (item.url.includes('projects')) projectsMenuName = item.name;
            if (item.url.includes('services')) servicesMenuName = item.name;
        });
        categoryOrder.push('Other');
    }

    // Resolves even on failure (post search still works); a failed fetch is
    // retried on the next open.
    function loadSearchData() {
        searchDataPromise ??= (async () => {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 10000);
            try {
                const response = await fetch(searchDataUrl, { signal: controller.signal });
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                // `zola serve` appends its live-reload <script> to every response;
                // strip it so local preview parses (production output is pure JSON).
                const text = await response.text();
                const devSuffix = text.indexOf('<script>window.LiveReloadOptions');
                applySearchData(JSON.parse(devSuffix === -1 ? text : text.slice(0, devSuffix)));
            } catch (e) {
                console.error('Failed to load search data', e);
                searchDataPromise = null;
            } finally {
                clearTimeout(timeoutId);
            }
        })();
        return searchDataPromise;
    }

    // Pagefind full-text index (built by `pagefind --site public` after zola build).
    // Loaded on first intent; its WebAssembly needs CSP 'wasm-unsafe-eval'.
    let pagefind = null;
    let pagefindPromise = null;

    function loadPagefind() {
        if (!pagefindUrl) return Promise.reject(new Error('No Pagefind bundle URL configured'));
        pagefindPromise ??= import(pagefindUrl)
            .then(async (pf) => {
                await pf.options({ baseUrl: siteBasePath });
                await pf.init();
                pagefind = pf;
            })
            .catch((err) => {
                pagefindPromise = null; // allow a retry on the next open
                throw err;
            });
        return pagefindPromise;
    }

    let searchSeq = 0; // guards against out-of-order async results
    let debounceTimer = null;
    let typeInterval = null;
    const fullPlaceHolder = (searchInput && searchInput.getAttribute('placeholder')) || "Type to Search…";

    function typePlaceHolder() {
        searchInput.setAttribute('placeholder', '');
        let i = 0;
        clearInterval(typeInterval);
        typeInterval = setInterval(() => {
            searchInput.setAttribute('placeholder', fullPlaceHolder.substring(0, i + 1));
            i++;
            if (i >= fullPlaceHolder.length) {
                clearInterval(typeInterval);
            }
        }, 45);
    }

    function renderEmptyState(message) {
        const empty = document.createElement('div');
        empty.className = 'search-empty-state';
        empty.textContent = message;
        searchResults.replaceChildren(empty);
    }

    function isSafeUrl(url) {
        if (!url || typeof url !== 'string') return false;
        const trimmed = url.trim();
        if (/^\s*javascript:/i.test(trimmed) || /^\s*data:/i.test(trimmed)) return false;
        return /^(https?:\/\/|\/|#)/i.test(trimmed);
    }

    // Lower-cased query terms, longest first so the highlight regex prefers them.
    function queryTerms(query) {
        const terms = new Set(query.toLowerCase().split(/\s+/).filter(t => t.length >= 2));
        return [...terms].sort((a, b) => b.length - a.length);
    }

    const escapeRegExp = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    // Append text to el, wrapping matched terms in <mark>.
    function appendHighlighted(el, text, terms) {
        if (terms.length === 0) {
            el.textContent = text;
            return;
        }
        const re = new RegExp(`(${terms.map(escapeRegExp).join('|')})`, 'gi');
        text.split(re).forEach((part, i) => {
            if (!part) return;
            if (i % 2 === 1) {
                const mark = document.createElement('mark');
                mark.textContent = part;
                el.appendChild(mark);
            } else {
                el.appendChild(document.createTextNode(part));
            }
        });
    }

    // Pagefind excerpts are entity-encoded text plus <mark> tags. Rebuild them
    // as text nodes and <mark> elements, never as raw markup.
    function appendExcerpt(el, html) {
        const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
        doc.body.childNodes.forEach(node => {
            if (node.nodeName === 'MARK') {
                const mark = document.createElement('mark');
                mark.textContent = node.textContent;
                el.appendChild(mark);
            } else {
                el.appendChild(document.createTextNode(node.textContent));
            }
        });
    }

    function openSearch() {
        renderEmptyState('Start typing to search');
        searchInput.value = '';
        
        if (typeof searchModal.showModal === 'function') {
            if (!searchModal.open) {
                searchModal.showModal();
            }
        }
        searchModal.classList.add('active');
        document.body.classList.add('no-scroll');
        
        typePlaceHolder();

        const focusInput = () => setTimeout(() => searchInput.focus(), 100);
        if (pagefind && searchDataPromise) {
            focusInput();
            return;
        }

        renderEmptyState('Indexing…');
        searchInput.disabled = true;
        // Project/service search still works if the Pagefind bundle is missing
        // (e.g. under `zola serve`; use `make preview-search` for full search).
        Promise.allSettled([loadPagefind(), loadSearchData()])
            .then(([pf]) => {
                if (pf.status === 'rejected') {
                    console.warn('Pagefind index unavailable; post search disabled. Run `make preview-search` locally.', pf.reason);
                }
                renderEmptyState('Start typing to search');
            })
            .finally(() => {
                searchInput.disabled = false;
                focusInput();
            });
    }

    function closeSearch() {
        searchModal.classList.remove('active');
        if (typeof searchModal.close === 'function' && searchModal.open) {
            searchModal.close();
        }
        
        const navItems = document.querySelector('.nav-items');
        if (navItems && navItems.classList.contains('active')) {
            // Keep overflow hidden if mobile menu is open
        } else {
            document.body.classList.remove('no-scroll');
        }
    }

    function getCategory(url) {
        for (const item of menuData) {
            if (item.url === '/') {
                if (url === '/') return item.name;
            } else if (!item.url.match(/^https?:/)) {
                if (url.includes(item.clean_url)) return item.name;
            }
        }
        return 'Other';
    }

    function searchProjects(query) {
        const q = query.toLowerCase();
        return projectData.filter(p =>
            p.name.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q) ||
            p.language.toLowerCase().includes(q)
        ).map(p => ({
            title: p.name,
            description: p.description,
            url: p.url,
            github: p.github || "",
            category: projectsMenuName
        }));
    }

    function searchServices(query) {
        const q = query.toLowerCase();
        return servicesData.filter(s =>
            s.name.toLowerCase().includes(q) ||
            s.description.toLowerCase().includes(q)
        ).map(s => ({
            title: s.name,
            description: s.description,
            url: s.url,
            github: s.github || "",
            category: servicesMenuName
        }));
    }

    async function performSearch(query) {
        const seq = ++searchSeq;
        if (!query || query.length < 2) {
            renderEmptyState('Start typing to search');
            return;
        }

        let results = [];
        const terms = queryTerms(query);

        if (pagefind) {
            try {
                const search = await pagefind.search(query);
                const pages = await Promise.all(search.results.slice(0, 20).map(r => r.data()));
                if (seq !== searchSeq) return; // a newer query has started
                results = pages.map(d => ({
                    title: d.meta?.title || d.url,
                    excerptHtml: d.excerpt,
                    url: d.url,
                    category: getCategory(d.url)
                }));
            } catch (err) {
                console.error('Pagefind search failed', err);
            }
        }
        if (seq !== searchSeq) return;

        const projectResults = searchProjects(query).slice(0, 10);
        const serviceResults = searchServices(query).slice(0, 10);
        const existingItems = new Set(results.map(r => r.title + '|' + r.url + '|' + (r.github || "")));
        
        projectResults.forEach(p => {
            const key = p.title + '|' + p.url + '|' + p.github;
            if (!existingItems.has(key)) {
                existingItems.add(key);
                results.push(p);
            }
        });
        
        serviceResults.forEach(s => {
            const key = s.title + '|' + s.url + '|' + s.github;
            if (!existingItems.has(key)) {
                existingItems.add(key);
                results.push(s);
            }
        });

        if (results.length === 0) {
            renderEmptyState('No results found for "' + query + '"');
            return;
        }

        const grouped = {};
        results.forEach(r => {
            if (!grouped[r.category]) grouped[r.category] = [];
            grouped[r.category].push(r);
        });

        const fragment = document.createDocumentFragment();
        categoryOrder.forEach(cat => {
            if (!grouped[cat]) return;
            const groupEl = document.createElement('div');
            groupEl.className = 'search-group';

            const headingEl = document.createElement('h3');
            headingEl.className = 'search-group-title';
            headingEl.appendChild(document.createTextNode(cat + ' '));

            const countEl = document.createElement('span');
            countEl.className = 'search-group-count';
            countEl.textContent = '(' + grouped[cat].length + ')';
            headingEl.appendChild(countEl);
            groupEl.appendChild(headingEl);

            grouped[cat].forEach(item => {
                const rawUrl = isSafeUrl(item.url) ? item.url : '#';
                const isExternal = rawUrl && (rawUrl.startsWith('http://') || rawUrl.startsWith('https://'));

                const linkEl = document.createElement('a');
                linkEl.href = rawUrl;
                linkEl.className = 'search-result-item';
                linkEl.setAttribute('role', 'option');
                if (isExternal) {
                    linkEl.target = '_blank';
                    linkEl.rel = 'noopener noreferrer';
                }

                const titleEl = document.createElement('span');
                titleEl.className = 'search-result-title';
                appendHighlighted(titleEl, item.title, terms);
                linkEl.appendChild(titleEl);

                if (item.excerptHtml || item.description) {
                    const descEl = document.createElement('span');
                    descEl.className = 'search-result-desc';
                    if (item.excerptHtml) {
                        appendExcerpt(descEl, item.excerptHtml);
                    } else {
                        appendHighlighted(descEl, String(item.description), terms);
                    }
                    linkEl.appendChild(descEl);
                }

                groupEl.appendChild(linkEl);
            });

            fragment.appendChild(groupEl);
        });

        searchResults.replaceChildren(fragment);
    }

    // Start fetching the index as soon as a visitor shows intent to search.
    const preload = () => {
        loadPagefind().catch(() => {});
        loadSearchData();
    };
    searchBtns.forEach(btn => {
        btn.addEventListener('pointerenter', preload, { once: true });
        btn.addEventListener('focus', preload, { once: true });
        btn.addEventListener('touchstart', preload, { once: true, passive: true });
        btn.addEventListener('click', openSearch);
    });
    if (searchClose) searchClose.addEventListener('click', closeSearch);
    if (searchBackdrop) searchBackdrop.addEventListener('click', closeSearch);

    searchModal.addEventListener('cancel', function(e) {
        e.preventDefault();
        closeSearch();
    });

    if (searchInput) {
        searchInput.addEventListener('input', function () {
            pagefind?.preload(this.value.trim());
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => performSearch(this.value.trim()), 250);
        });
    }

    document.addEventListener('keydown', function (e) {
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault();
            const isOpen = searchModal.open || searchModal.classList.contains('active');
            if (isOpen) {
                closeSearch();
            } else {
                openSearch();
            }
        }
        if (e.key === 'Escape') {
            const isOpen = searchModal.open || searchModal.classList.contains('active');
            if (isOpen) {
                e.preventDefault();
                closeSearch();
            }
        }
    });

    searchModal.addEventListener('keydown', function (e) {
        const isOpen = searchModal.open || searchModal.classList.contains('active');
        if (!isOpen) return;

        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            const results = Array.from(searchResults.querySelectorAll('.search-result-item'));
            if (results.length === 0) return;
            
            e.preventDefault();
            const active = document.activeElement;
            const currentIndex = results.indexOf(active);
            let nextIndex = 0;

            if (e.key === 'ArrowDown') {
                nextIndex = currentIndex < results.length - 1 ? currentIndex + 1 : 0;
            } else {
                nextIndex = currentIndex > 0 ? currentIndex - 1 : results.length - 1;
            }
            results[nextIndex].focus();
            return;
        }

        if (e.key === 'Tab') {
            const focusable = Array.from(
                searchModal.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])')
            ).filter(el => !el.closest('[aria-hidden="true"]'));

            if (focusable.length === 0) return;

            const first = focusable[0];
            const last = focusable[focusable.length - 1];

            if (e.shiftKey) {
                if (document.activeElement === first || document.activeElement === searchModal) {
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
})();
