// Mermaid loader: converts ```mermaid code blocks into diagrams.
// The ESM build (static/js/mermaid/) is imported only when the first diagram
// approaches the viewport; mermaid then fetches just the chunks each diagram
// type needs, instead of a multi-megabyte bundle on every page.
(() => {
    const entryUrl = document.currentScript?.dataset.mermaidSrc;
    if (!entryUrl) return;

    const getMermaidTheme = () =>
        document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'default';

    // Wait for a layout-stable frame so containers have their final size.
    const afterLayout = () =>
        new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

    // mermaid stamps fixed width/height on each SVG. Strip them and rely on
    // the viewBox so the diagram scales within its container.
    const makeSvgsResponsive = () => {
        document.querySelectorAll('.mermaid svg').forEach((svg) => {
            const w = svg.getAttribute('width');
            const h = svg.getAttribute('height');
            if (!w || !h) return;
            if (!svg.getAttribute('viewBox') && !w.includes('%') && !h.includes('%')) {
                svg.setAttribute('viewBox', `0 0 ${parseFloat(w)} ${parseFloat(h)}`);
            }
            svg.removeAttribute('width');
            svg.removeAttribute('height');
            svg.style.setProperty('--svg-max-width', w.includes('%') ? w : `${parseFloat(w)}px`);
        });
    };

    let mermaidPromise = null;
    const loadMermaid = () => {
        mermaidPromise ??= import(entryUrl).then((mod) => mod.default);
        return mermaidPromise;
    };

    const renderAll = async () => {
        const mermaid = await loadMermaid();

        // Reset already-rendered diagrams so a theme switch re-renders them.
        document.querySelectorAll('.mermaid[data-mermaid-source]').forEach((el) => {
            el.removeAttribute('data-processed');
            el.textContent = el.getAttribute('data-mermaid-source') ?? '';
        });

        // Mermaid 12 defaults to ELK layout and the "neo" look; pin the
        // classic dagre look so existing diagrams keep their appearance.
        mermaid.initialize({
            startOnLoad: false,
            theme: getMermaidTheme(),
            layout: 'dagre',
            look: 'classic',
            fontFamily: 'var(--font-body), system-ui, sans-serif',
        });

        await document.fonts.ready;
        await afterLayout();
        await mermaid.run();
        makeSvgsResponsive();
    };

    const init = () => {
        const blocks = document.querySelectorAll(
            'pre[data-lang="mermaid"], code[data-lang="mermaid"], pre > code.language-mermaid'
        );
        if (blocks.length === 0) return;

        const diagrams = [];
        blocks.forEach((block) => {
            const pre = block.tagName === 'PRE' ? block : block.closest('pre') ?? block.parentElement;
            if (!pre?.isConnected) return; // already replaced via its <code> child
            const text = block.textContent;
            const div = document.createElement('div');
            div.className = 'mermaid';
            div.setAttribute('data-mermaid-source', text);
            div.textContent = text;
            pre.replaceWith(div);
            diagrams.push(div);
        });

        let started = false;
        const start = () => {
            if (started) return;
            started = true;
            renderAll().catch((err) => console.error('Mermaid failed to render:', err));

            // Re-render when the site theme changes.
            new MutationObserver(() => {
                renderAll().catch((err) => console.error('Mermaid failed to render:', err));
            }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
        };

        if (!('IntersectionObserver' in window)) {
            start();
            return;
        }
        const io = new IntersectionObserver((entries) => {
            if (entries.some((e) => e.isIntersecting)) {
                io.disconnect();
                start();
            }
        }, { rootMargin: '400px 0px' });
        diagrams.forEach((d) => io.observe(d));
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init, { once: true });
    } else {
        init();
    }
})();
