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

    function truncateLabel(str, maxLen) {
        return str.length > maxLen ? str.slice(0, maxLen - 1) + '…' : str;
    }

    function renderVisualSvgTree(p, parent, grandparent, siblings, children) {
        const nodeW = 132;
        const nodeH = 44;
        const gapX = 16;
        const rowY = [];
        const rows = [];

        if (grandparent) rows.push({ key: 'gp', items: [grandparent] });
        if (parent) rows.push({ key: 'p', items: [parent] });

        // Middle row: selected person + up to 4 siblings (centered)
        const maxSibs = 4;
        const shownSibs = siblings.slice(0, maxSibs);
        const leftSibs = shownSibs.slice(0, Math.floor(shownSibs.length / 2));
        const rightSibs = shownSibs.slice(Math.floor(shownSibs.length / 2));
        const midItems = [...leftSibs, p, ...rightSibs];
        rows.push({ key: 'mid', items: midItems, extraSibs: Math.max(0, siblings.length - maxSibs) });

        // Bottom row: up to 5 children
        const maxKids = 5;
        if (children.length) {
            rows.push({
                key: 'kids',
                items: children.slice(0, maxKids),
                extraKids: Math.max(0, children.length - maxKids)
            });
        }

        const maxCols = Math.max(...rows.map((r) => r.items.length), 1);
        const padX = 24;
        const padY = 20;
        const rowGap = 46;
        const svgW = Math.max(560, maxCols * (nodeW + gapX) - gapX + padX * 2);
        const svgH = rows.length * nodeH + (rows.length - 1) * rowGap + padY * 2;

        const pos = new Map();
        rows.forEach((row, rIdx) => {
            const y = padY + rIdx * (nodeH + rowGap);
            rowY.push(y);
            const rowW = row.items.length * nodeW + (row.items.length - 1) * gapX;
            const startX = (svgW - rowW) / 2;
            row.items.forEach((item, cIdx) => {
                pos.set(item.id, {
                    x: startX + cIdx * (nodeW + gapX),
                    y,
                    cx: startX + cIdx * (nodeW + gapX) + nodeW / 2
                });
            });
        });

        function bezier(x1, y1, x2, y2) {
            const my = (y1 + y2) / 2;
            return `<path d="M ${x1} ${y1} C ${x1} ${my}, ${x2} ${my}, ${x2} ${y2}" fill="none" stroke="#d0d7de" stroke-width="1.6"/>`;
        }

        let edges = '';
        if (grandparent && parent) {
            const a = pos.get(grandparent.id);
            const b = pos.get(parent.id);
            edges += bezier(a.cx, a.y + nodeH, b.cx, b.y);
        }
        if (parent) {
            const a = pos.get(parent.id);
            midItems.forEach((m) => {
                const b = pos.get(m.id);
                edges += bezier(a.cx, a.y + nodeH, b.cx, b.y);
            });
        }
        if (children.length) {
            const a = pos.get(p.id);
            children.slice(0, maxKids).forEach((c) => {
                const b = pos.get(c.id);
                edges += bezier(a.cx, a.y + nodeH, b.cx, b.y);
            });
        }

        let nodes = '';
        rows.forEach((row) => {
            row.items.forEach((item) => {
                const { x, y, cx } = pos.get(item.id);
                const isFocus = item.id === p.id;
                const yrs = formatYears(item);
                const fill = isFocus ? '#fff0f3' : '#fafafa';
                const stroke = isFocus ? '#e11d48' : '#d8dee4';
                const strokeW = isFocus ? '2' : '1.2';
                const textFill = isFocus ? '#be123c' : '#1f2328';
                const labelY = yrs ? y + 19 : y + 26;

                nodes += `
                    <g class="svg-tree-node${isFocus ? ' is-focus' : ''}" data-id="${item.id}" role="button" tabindex="0">
                        <rect x="${x}" y="${y}" width="${nodeW}" height="${nodeH}" rx="8" fill="${fill}" stroke="${stroke}" stroke-width="${strokeW}"/>
                        <text x="${cx}" y="${labelY}" text-anchor="middle" font-size="11.5" font-weight="${isFocus ? '700' : '600'}" fill="${textFill}">${escapeHtml(truncateLabel(item.name, 17))}</text>
                        ${yrs ? `<text x="${cx}" y="${y + 34}" text-anchor="middle" font-size="9.5" fill="#59636e">${escapeHtml(yrs)}</text>` : ''}
                    </g>
                `;
            });
        });

        const notes = [];
        const midRow = rows.find((r) => r.key === 'mid');
        const kidRow = rows.find((r) => r.key === 'kids');
        if (midRow && midRow.extraSibs) notes.push(`+${midRow.extraSibs} more siblings listed below`);
        if (kidRow && kidRow.extraKids) notes.push(`+${kidRow.extraKids} more children listed below`);

        return `
            <div class="visual-tree-wrap">
                <div class="visual-tree-head">
                    <h3>Interactive Family Diagram</h3>
                    <span>Click any box to walk the tree</span>
                </div>
                <div class="visual-tree-scroll">
                    <svg class="visual-tree-svg" viewBox="0 0 ${svgW} ${svgH}" width="${svgW}" height="${svgH}" role="img" aria-label="Visual family tree around ${escapeHtml(p.name)}">
                        ${edges}
                        ${nodes}
                    </svg>
                </div>
                ${notes.length ? `<p class="visual-tree-note">${escapeHtml(notes.join(' · '))}</p>` : ''}
            </div>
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
        const grandparent = parent && parent.parentId ? byId.get(parent.parentId) : null;
        const siblings = p.siblings.map((sid) => byId.get(sid)).filter(Boolean);
        const children = p.children.map((cid) => byId.get(cid)).filter(Boolean);
        const yrs = formatYears(p);

        const visualTreeHtml = renderVisualSvgTree(p, parent, grandparent, siblings, children);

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
                    <button type="button" class="copy-link-btn" id="copy-person-link" data-person-id="${p.id}" title="Copy direct link to ${escapeHtml(p.name)}">
                        <i class="fas fa-link" aria-hidden="true"></i> <span>Copy Link</span>
                    </button>
                </div>
                <div class="person-meta">
                    ${yrs ? `<span><i class="far fa-calendar" aria-hidden="true"></i> ${escapeHtml(yrs)}</span>` : ''}
                    ${p.ref ? `<span><i class="fas fa-feather-alt" aria-hidden="true"></i> ${escapeHtml(p.ref)}</span>` : ''}
                    ${descCount ? `<span><i class="fas fa-users" aria-hidden="true"></i> ${descCount} descendants</span>` : ''}
                </div>
            </div>
            ${visualTreeHtml}
            <div class="rel-sections">
                ${parentHtml}
                ${siblingsHtml}
                ${childrenHtml}
                ${subtreeHtml}
            </div>
        `;

        const copyBtn = document.getElementById('copy-person-link');
        if (copyBtn) {
            copyBtn.addEventListener('click', async () => {
                const url = `${window.location.origin}${window.location.pathname}#id=${p.id}`;
                try {
                    await navigator.clipboard.writeText(url);
                } catch {
                    const ta = document.createElement('textarea');
                    ta.value = url;
                    document.body.appendChild(ta);
                    ta.select();
                    document.execCommand('copy');
                    ta.remove();
                }
                const span = copyBtn.querySelector('span');
                const icon = copyBtn.querySelector('i');
                copyBtn.classList.add('is-copied');
                if (span) span.textContent = 'Copied!';
                if (icon) icon.className = 'fas fa-check';
                setTimeout(() => {
                    copyBtn.classList.remove('is-copied');
                    if (span) span.textContent = 'Copy Link';
                    if (icon) icon.className = 'fas fa-link';
                }, 1800);
            });
        }

        // Update active highlight in directory
        document.querySelectorAll('.ancestry-name-btn.is-selected').forEach((el) => el.classList.remove('is-selected'));
        const activeBtn = document.querySelector(`.ancestry-name-btn[data-id="${id}"]`);
        if (activeBtn) {
            activeBtn.classList.add('is-selected');
        }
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

    function renderTimeline(people) {
        const barsEl = document.getElementById('timeline-bars');
        const erasEl = document.getElementById('timeline-eras');
        if (!barsEl || !erasEl) return;

        const dated = people
            .map((p) => {
                const m = (p.born || '').match(/\d{4}/);
                return m ? { ...p, year: Number(m[0]) } : null;
            })
            .filter((p) => p && p.year >= 1640 && p.year <= 2020);

        // 25-year buckets from 1640 to 2000
        const buckets = [];
        for (let y = 1640; y < 2000; y += 25) {
            const count = dated.filter((p) => p.year >= y && p.year < y + 25).length;
            buckets.push({ start: y, end: y + 24, count });
        }
        const maxCount = Math.max(...buckets.map((b) => b.count), 1);

        barsEl.innerHTML = buckets
            .map((b) => {
                const pct = b.count ? Math.max(6, Math.round((b.count / maxCount) * 100)) : 2;
                return `
                    <div class="tl-bar-col" title="${b.start}–${b.end}: ${b.count} recorded births">
                        <span class="tl-bar-count">${b.count || ''}</span>
                        <div class="tl-bar-track">
                            <div class="tl-bar-fill${b.count ? '' : ' is-empty'}" style="height:${pct}%"></div>
                        </div>
                        <span class="tl-bar-year">${b.start}</span>
                    </div>
                `;
            })
            .join('');

        const ERAS = [
            {
                range: [1640, 1752],
                label: '1645 – 1752',
                title: 'Mughal Kashmir',
                context: 'Emperor Aurangzeb rules Delhi (1658–1707) and Governor Muzafar Khan governs Kashmir (1690–1692), as noted directly in the top-left historical box of the family scroll.'
            },
            {
                range: [1753, 1845],
                label: '1753 – 1845',
                title: 'Afghan & Sikh Eras in Kashmir',
                context: 'Generations 5–7 expand the Munshi family tree across Kashmir during the Durrani and Sikh Empire periods.'
            },
            {
                range: [1846, 1946],
                label: '1846 – 1946',
                title: 'Dogra Princely State & Beginning of the Scroll',
                context: 'In 1924, Dina Nath Munshi (s/o Aftab Joo Munshi) begins his 60-year research effort to document every branch of the family on parchment.'
            },
            {
                range: [1947, 1984],
                label: '1947 – 1984',
                title: 'Post-Independence India',
                context: 'The largest recorded wave of births across generations 10–12; Dina Nath Munshi completes the parchment scroll in 1984 and signs it on 1 March 1985.'
            },
            {
                range: [1985, 2025],
                label: '1985 – Present',
                title: 'Modern Generation & Digital Preservation',
                context: 'Sunil Munshi furthers the family manuscript into digital form; Generation 13 carries the lineage forward into the modern diaspora.'
            }
        ];

        erasEl.innerHTML = ERAS.map((era) => {
            const members = dated
                .filter((p) => p.year >= era.range[0] && p.year <= era.range[1])
                .sort((a, b) => a.year - b.year);
            const sample = members.slice(0, 10);
            const more = Math.max(0, members.length - sample.length);

            return `
                <article class="era-card">
                    <div class="era-marker">
                        <span class="era-years">${era.label}</span>
                        <span class="era-count">${members.length} recorded</span>
                    </div>
                    <div class="era-body">
                        <h3>${era.title}</h3>
                        <p>${era.context}</p>
                        <div class="era-people">
                            ${sample
                                .map(
                                    (m) => `
                                <button type="button" class="era-person-chip" data-jump-person="${m.id}">
                                    ${escapeHtml(m.name)} <span>(${m.year})</span>
                                </button>
                            `
                                )
                                .join('')}
                            ${more ? `<span class="era-more">+${more} more</span>` : ''}
                        </div>
                    </div>
                </article>
            `;
        }).join('');
    }

    function switchToTab(target) {
        const tabs = document.querySelectorAll('.ancestry-tab');
        const panels = {
            explorer: document.getElementById('tab-explorer'),
            timeline: document.getElementById('tab-timeline'),
            scrolls: document.getElementById('tab-scrolls')
        };
        tabs.forEach((t) => {
            const active = t.dataset.tab === target;
            t.classList.toggle('is-active', active);
            t.setAttribute('aria-selected', String(active));
        });
        Object.entries(panels).forEach(([key, panel]) => {
            if (panel) panel.classList.toggle('hide', key !== target);
        });
        if (target === 'scrolls' && window._initScrollPanorama) {
            requestAnimationFrame(window._initScrollPanorama);
        }
    }

    function setupTabs() {
        document.querySelectorAll('.ancestry-tab').forEach((tab) => {
            tab.addEventListener('click', () => switchToTab(tab.dataset.tab));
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
            <span class="stat-pill"><strong>1</strong> Stitched Scroll</span>
        `;

        // Initial person from hash (#id=151) or rootId (1 = Anand Joo Tikoo)
        const hashMatch = window.location.hash.match(/#id=(\d+)/);
        const startId = hashMatch && byId.has(Number(hashMatch[1])) ? Number(hashMatch[1]) : data.rootId;

        selectedId = startId;
        renderDirectory();
        renderPersonDetail(startId);
        renderTimeline(data.people);

        // Quick-start & timeline jump-to-person buttons
        document.addEventListener('click', (e) => {
            const jumpBtn = e.target.closest('[data-jump-person]');
            if (!jumpBtn) return;
            const id = Number(jumpBtn.dataset.jumpPerson);
            if (!byId.has(id)) return;
            switchToTab('explorer');
            renderPersonDetail(id);
            document.getElementById('ancestry-detail').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });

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
