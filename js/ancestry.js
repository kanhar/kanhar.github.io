(function () {
    'use strict';

    let byId = new Map();
    let allPeople = [];
    let selectedId = 1;
    let searchQuery = '';

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function formatYears(p) {
        if (p.born && p.died) return `${p.born}–${p.died}`;
        if (p.born) return `b. ${p.born}`;
        if (p.died) return `d. ${p.died}`;
        return '';
    }

    function getAncestors(id) {
        const chain = [];
        const seen = new Set();
        let curr = byId.get(id);
        while (curr && !seen.has(curr.id)) {
            seen.add(curr.id);
            chain.unshift(curr);
            curr = curr.parentId ? byId.get(curr.parentId) : null;
        }
        return chain;
    }

    function countDescendants(id, seen = new Set()) {
        if (seen.has(id)) return 0;
        seen.add(id);
        const p = byId.get(id);
        if (!p || !p.children.length) return 0;
        let total = 0;
        for (const cid of p.children) {
            total += 1 + countDescendants(cid, seen);
        }
        return total;
    }

    function renderDirectory() {
        const listEl = document.getElementById('ancestry-name-list');
        const countEl = document.getElementById('ancestry-match-count');
        const q = searchQuery.trim().toLowerCase();

        const filtered = allPeople.filter((p) => {
            if (!q) return true;
            return (
                p.name.toLowerCase().includes(q) ||
                (p.born && p.born.toLowerCase().includes(q)) ||
                (p.died && p.died.toLowerCase().includes(q)) ||
                (p.ref && p.ref.toLowerCase().includes(q))
            );
        });

        countEl.textContent = q
            ? `${filtered.length} of ${allPeople.length} matches`
            : `${allPeople.length} individuals (A–Z)`;

        if (!filtered.length) {
            listEl.innerHTML = `<li class="ancestry-empty">No matching family members found.</li>`;
            return;
        }

        listEl.innerHTML = filtered
            .map((p) => {
                const yrs = formatYears(p);
                const active = p.id === selectedId ? ' is-selected' : '';
                return `
                    <li>
                        <button type="button" class="ancestry-name-btn${active}" data-id="${p.id}">
                            <span class="name-text">${escapeHtml(p.name)}</span>
                            ${yrs ? `<span class="name-years">${escapeHtml(yrs)}</span>` : ''}
                        </button>
                    </li>
                `;
            })
            .join('');
    }

    function renderTreeBranch(id, depth = 0, maxAutoExpand = 2, seen = new Set()) {
        if (seen.has(id)) return '';
        seen.add(id);
        const p = byId.get(id);
        if (!p) return '';

        const yrs = formatYears(p);
        const hasKids = p.children.length > 0;
        const isCurrent = p.id === selectedId;

        if (!hasKids) {
            return `
                <li class="tree-leaf">
                    <button type="button" class="tree-node-btn${isCurrent ? ' is-current' : ''}" data-id="${p.id}">
                        <span class="tree-dot"></span>
                        <span>${escapeHtml(p.name)}</span>
                        ${yrs ? `<small>${escapeHtml(yrs)}</small>` : ''}
                    </button>
                </li>
            `;
        }

        const openAttr = depth < maxAutoExpand ? ' open' : '';
        const childrenHtml = p.children
            .map((cid) => renderTreeBranch(cid, depth + 1, maxAutoExpand, seen))
            .join('');

        return `
            <li class="tree-branch">
                <details${openAttr}>
                    <summary>
                        <button type="button" class="tree-node-btn${isCurrent ? ' is-current' : ''}" data-id="${p.id}">
                            <span>${escapeHtml(p.name)}</span>
                            ${yrs ? `<small>${escapeHtml(yrs)}</small>` : ''}
                            <span class="tree-kid-count">${p.children.length}</span>
                        </button>
                    </summary>
                    <ul>${childrenHtml}</ul>
                </details>
            </li>
        `;
    }

    function renderPersonDetail(id) {
        const detailEl = document.getElementById('ancestry-detail');
        const p = byId.get(id);
        if (!p) return;

        selectedId = id;
        if (window.location.hash !== `#id=${id}`) {
            history.replaceState(null, '', `#id=${id}`);
        }

        const ancestors = getAncestors(id);
        const generation = ancestors.length;
        const descCount = countDescendants(id);
        const parent = p.parentId ? byId.get(p.parentId) : null;
        const siblings = p.siblings.map((sid) => byId.get(sid)).filter(Boolean);
        const children = p.children.map((cid) => byId.get(cid)).filter(Boolean);
        const yrs = formatYears(p);

        const lineageHtml = ancestors
            .map((anc, idx) => {
                const isLast = idx === ancestors.length - 1;
                if (isLast) {
                    return `<span class="lineage-current">Gen ${idx + 1}: ${escapeHtml(anc.name)}</span>`;
                }
                return `<button type="button" class="lineage-link" data-id="${anc.id}">Gen ${idx + 1}: ${escapeHtml(anc.name)}</button>`;
            })
            .join('<span class="lineage-arrow" aria-hidden="true">&rarr;</span>');

        const parentHtml = parent
            ? `
                <div class="rel-group">
                    <h3>Parent</h3>
                    <div class="rel-chips">
                        <button type="button" class="rel-card" data-id="${parent.id}">
                            <strong>${escapeHtml(parent.name)}</strong>
                            ${formatYears(parent) ? `<span>${escapeHtml(formatYears(parent))}</span>` : ''}
                        </button>
                    </div>
                </div>
            `
            : '';

        const siblingsHtml = siblings.length
            ? `
                <div class="rel-group">
                    <h3>Siblings (${siblings.length})</h3>
                    <div class="rel-chips">
                        ${siblings
                            .map(
                                (s) => `
                            <button type="button" class="rel-card" data-id="${s.id}">
                                <strong>${escapeHtml(s.name)}</strong>
                                ${formatYears(s) ? `<span>${escapeHtml(formatYears(s))}</span>` : ''}
                            </button>
                        `
                            )
                            .join('')}
                    </div>
                </div>
            `
            : '';

        const childrenHtml = children.length
            ? `
                <div class="rel-group">
                    <h3>Children (${children.length})</h3>
                    <div class="rel-chips">
                        ${children
                            .map((c) => {
                                const sub = c.children.length ? `${c.children.length} ${c.children.length === 1 ? 'child' : 'children'}` : '';
                                const meta = [formatYears(c), sub].filter(Boolean).join(' · ');
                                return `
                                    <button type="button" class="rel-card" data-id="${c.id}">
                                        <strong>${escapeHtml(c.name)}</strong>
                                        ${meta ? `<span>${escapeHtml(meta)}</span>` : ''}
                                    </button>
                                `;
                            })
                            .join('')}
                    </div>
                </div>
            `
            : '';

        const subtreeHtml = children.length
            ? `
                <div class="rel-group">
                    <h3>Descendant Tree (${descCount} ${descCount === 1 ? 'descendant' : 'descendants'})</h3>
                    <ul class="ancestry-tree">
                        ${renderTreeBranch(id, 0, 2)}
                    </ul>
                </div>
            `
            : '';

        detailEl.innerHTML = `
            <nav class="lineage-bar" aria-label="Ancestral lineage">${lineageHtml}</nav>
            <div class="person-hero">
                <div class="person-hero-top">
                    <h2>${escapeHtml(p.name)}</h2>
                    <span class="gen-badge">Generation ${generation}</span>
                </div>
                <div class="person-meta">
                    ${yrs ? `<span><i class="far fa-calendar" aria-hidden="true"></i> ${escapeHtml(yrs)}</span>` : ''}
                    ${p.ref ? `<span><i class="fas fa-feather-alt" aria-hidden="true"></i> ${escapeHtml(p.ref)}</span>` : ''}
                    ${descCount ? `<span><i class="fas fa-users" aria-hidden="true"></i> ${descCount} descendants</span>` : ''}
                </div>
            </div>
            <div class="rel-sections">
                ${parentHtml}
                ${siblingsHtml}
                ${childrenHtml}
                ${subtreeHtml}
            </div>
        `;

        // Update active highlight in directory
        document.querySelectorAll('.ancestry-name-btn.is-selected').forEach((el) => el.classList.remove('is-selected'));
        const activeBtn = document.querySelector(`.ancestry-name-btn[data-id="${id}"]`);
        if (activeBtn) {
            activeBtn.classList.add('is-selected');
        }
    }

    function renderScrolls(scrolls) {
        const grid = document.getElementById('ancestry-scroll-grid');
        if (!grid) return;

        grid.innerHTML = scrolls
            .map((src, idx) => {
                const label = `Scroll Part ${idx + 1}`;
                const loading = idx < 6 ? 'eager' : 'lazy';
                return `
                    <a href="${src}" class="card-item scroll-card" data-index="${idx}">
                        <div class="card-media">
                            <img src="${src}" alt="${label}" loading="${loading}" decoding="async">
                        </div>
                        <div class="card-label">
                            <span>${label}</span>
                        </div>
                    </a>
                `;
            })
            .join('');

        grid.querySelectorAll('img').forEach((img) => {
            if (img.complete && img.naturalWidth > 0) img.classList.add('is-loaded');
            else img.addEventListener('load', () => img.classList.add('is-loaded'), { once: true });
        });

        // Reuse the site lightbox for full-size manuscript viewing
        const items = scrolls.map((src, idx) => ({
            src,
            isVideo: false,
            alt: `Original Manuscript — Scroll Part ${idx + 1}`
        }));

        grid.querySelectorAll('.scroll-card').forEach((card, idx) => {
            card.addEventListener('click', (e) => {
                e.preventDefault();
                if (window.SiteGallery && window.SiteGallery.openLightbox) {
                    window.SiteGallery.openLightbox(items, idx);
                } else {
                    window.open(items[idx].src, '_blank', 'noopener');
                }
            });
        });
    }

    function setupPanoramaViewer() {
        const viewport = document.getElementById('panorama-viewport');
        const img = document.getElementById('panorama-img');
        const scrubber = document.getElementById('panorama-scrubber');
        const zoomLabel = document.getElementById('pano-zoom-label');
        const zoomInBtn = document.getElementById('pano-zoom-in');
        const zoomOutBtn = document.getElementById('pano-zoom-out');
        if (!viewport || !img) return;

        let zoom = 1;
        const MIN_ZOOM = 1;
        const MAX_ZOOM = 2.75;
        let initialized = false;

        function applyZoom(newZoom, anchorRatioX) {
            const maxScrollBefore = Math.max(1, viewport.scrollWidth - viewport.clientWidth);
            const ratio = anchorRatioX !== undefined ? anchorRatioX : viewport.scrollLeft / maxScrollBefore;

            zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, newZoom));
            img.style.height = `${Math.round(440 * zoom)}px`;
            if (zoomLabel) zoomLabel.textContent = `${Math.round(zoom * 100)}%`;

            const maxScrollAfter = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
            viewport.scrollLeft = Math.round(ratio * maxScrollAfter);
            syncScrubber();
        }

        function syncScrubber() {
            if (!scrubber) return;
            const maxScroll = viewport.scrollWidth - viewport.clientWidth;
            if (maxScroll <= 0) return;
            scrubber.value = String(Math.round((viewport.scrollLeft / maxScroll) * 1000));
        }

        function jumpTo(fraction) {
            const maxScroll = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
            viewport.scrollTo({ left: Math.round(fraction * maxScroll), behavior: 'smooth' });
        }

        // Center on Anand Joo Tikoo (~56%) when first opened
        function ensureCentered() {
            if (initialized) return;
            if (img.complete && img.naturalWidth > 0 && viewport.clientWidth > 0) {
                initialized = true;
                applyZoom(1, 0.56);
            }
        }

        img.addEventListener('load', () => {
            img.classList.add('is-loaded');
            ensureCentered();
        });

        // Expose hook for tab switch
        window._initScrollPanorama = ensureCentered;

        // Drag to pan
        let isDragging = false;
        let startX = 0;
        let startY = 0;
        let startScrollLeft = 0;
        let startScrollTop = 0;

        viewport.addEventListener('mousedown', (e) => {
            isDragging = true;
            viewport.classList.add('is-dragging');
            startX = e.pageX;
            startY = e.pageY;
            startScrollLeft = viewport.scrollLeft;
            startScrollTop = viewport.scrollTop;
        });

        window.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            e.preventDefault();
            viewport.scrollLeft = startScrollLeft - (e.pageX - startX);
            viewport.scrollTop = startScrollTop - (e.pageY - startY);
        });

        window.addEventListener('mouseup', () => {
            isDragging = false;
            viewport.classList.remove('is-dragging');
        });

        viewport.addEventListener('scroll', syncScrubber, { passive: true });

        if (scrubber) {
            scrubber.addEventListener('input', () => {
                const maxScroll = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
                viewport.scrollLeft = Math.round((Number(scrubber.value) / 1000) * maxScroll);
            });
        }

        if (zoomInBtn) zoomInBtn.addEventListener('click', () => applyZoom(zoom + 0.35));
        if (zoomOutBtn) zoomOutBtn.addEventListener('click', () => applyZoom(zoom - 0.35));

        document.querySelectorAll('[data-jump]').forEach((btn) => {
            btn.addEventListener('click', () => jumpTo(Number(btn.dataset.jump)));
        });
    }

    function setupTabs() {
        const tabs = document.querySelectorAll('.ancestry-tab');
        const panels = {
            explorer: document.getElementById('tab-explorer'),
            scrolls: document.getElementById('tab-scrolls')
        };

        tabs.forEach((tab) => {
            tab.addEventListener('click', () => {
                const target = tab.dataset.tab;
                tabs.forEach((t) => {
                    const active = t === tab;
                    t.classList.toggle('is-active', active);
                    t.setAttribute('aria-selected', String(active));
                });
                Object.entries(panels).forEach(([key, panel]) => {
                    panel.classList.toggle('hide', key !== target);
                });
                if (target === 'scrolls' && window._initScrollPanorama) {
                    requestAnimationFrame(window._initScrollPanorama);
                }
            });
        });
    }

    async function init() {
        setupTabs();
        setupPanoramaViewer();

        const res = await fetch('data/ancestry.json');
        const data = await res.json();

        document.getElementById('ancestry-subtitle').textContent = data.subtitle;
        document.getElementById('ancestry-intro').textContent = data.intro;

        const named = data.people.filter((p) => p.name && p.name.trim());
        data.people.forEach((p) => {
            if (!p.name || !p.name.trim()) p.name = '(Unnamed)';
        });

        allPeople = named.slice().sort((a, b) => a.name.localeCompare(b.name));
        byId = new Map(data.people.map((p) => [p.id, p]));

        // Compute max generation depth
        let maxGen = 1;
        for (const p of data.people) {
            const g = getAncestors(p.id).length;
            if (g > maxGen) maxGen = g;
        }

        document.getElementById('ancestry-stats').innerHTML = `
            <span class="stat-pill"><strong>${allPeople.length}</strong> Named Individuals</span>
            <span class="stat-pill"><strong>${maxGen}</strong> Generations</span>
            <span class="stat-pill"><strong>1645</strong> Earliest Record</span>
            <span class="stat-pill"><strong>${data.scrolls.length}</strong> Manuscript Scrolls</span>
        `;

        // Initial person from hash (#id=151) or rootId (1 = Anand Joo Tikoo)
        const hashMatch = window.location.hash.match(/#id=(\d+)/);
        const startId = hashMatch && byId.has(Number(hashMatch[1])) ? Number(hashMatch[1]) : data.rootId;

        selectedId = startId;
        renderDirectory();
        renderPersonDetail(startId);
        renderScrolls(data.scrolls);

        // Search handler
        const searchInput = document.getElementById('ancestry-search');
        searchInput.addEventListener('input', (e) => {
            searchQuery = e.target.value;
            renderDirectory();
        });

        // Delegated click handler for all person buttons
        document.getElementById('tab-explorer').addEventListener('click', (e) => {
            const btn = e.target.closest('[data-id]');
            if (!btn) return;
            const id = Number(btn.dataset.id);
            if (byId.has(id)) {
                renderPersonDetail(id);
                // On mobile, scroll detail panel into view when clicking from directory
                if (window.innerWidth <= 900 && btn.classList.contains('ancestry-name-btn')) {
                    document.getElementById('ancestry-detail').scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
