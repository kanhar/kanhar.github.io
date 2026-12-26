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

    function getInitials(name) {
        return String(name || '?')
            .replace(/[^a-zA-Z\s]/g, ' ')
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((w) => w[0].toUpperCase())
            .join('') || '?';
    }

    function renderProfileLinkBtn(url) {
        if (!url) return '';
        const isLinkedIn = /linkedin\.com/i.test(url);
        const icon = isLinkedIn ? 'fab fa-linkedin' : 'fas fa-globe';
        const label = isLinkedIn ? 'LinkedIn' : 'Profile';
        return `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" class="profile-ext-btn" title="Open ${label}"><i class="${icon}" aria-hidden="true"></i> ${label}</a>`;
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
                    <div class="visual-tree-actions">
                        <span>Click any box to walk the tree</span>
                        <button type="button" class="open-fulltree-btn" data-open-fulltree="${p.id}">
                            <i class="fas fa-project-diagram" aria-hidden="true"></i> Open Full Tree Map
                        </button>
                    </div>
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

        const avatarHtml = p.photo
            ? `<img src="${escapeHtml(p.photo)}" alt="${escapeHtml(p.name)}" class="person-avatar-img">`
            : `<span class="person-avatar-initials" aria-hidden="true">${escapeHtml(getInitials(p.name))}</span>`;

        detailEl.innerHTML = `
            <nav class="lineage-bar" aria-label="Ancestral lineage">${lineageHtml}</nav>
            <div class="person-hero">
                <div class="person-hero-top">
                    <div class="person-identity">
                        <div class="person-avatar">${avatarHtml}</div>
                        <div>
                            <div class="person-name-line">
                                <h2>${escapeHtml(p.name)}</h2>
                                <span class="gen-badge">Generation ${generation}</span>
                            </div>
                            <div class="person-meta">
                                ${yrs ? `<span><i class="far fa-calendar" aria-hidden="true"></i> ${escapeHtml(yrs)}</span>` : ''}
                                ${p.ref ? `<span><i class="fas fa-feather-alt" aria-hidden="true"></i> ${escapeHtml(p.ref)}</span>` : ''}
                                ${descCount ? `<span><i class="fas fa-users" aria-hidden="true"></i> ${descCount} descendants</span>` : ''}
                            </div>
                        </div>
                    </div>
                    <div class="person-hero-actions">
                        ${renderProfileLinkBtn(p.profileUrl)}
                        <button type="button" class="contrib-trigger-btn" data-open-contrib="add_child" data-target-id="${p.id}" title="Submit a new child under ${escapeHtml(p.name)}">
                            <i class="fas fa-user-plus" aria-hidden="true"></i> Add Child
                        </button>
                        <button type="button" class="copy-link-btn" data-open-contrib="edit_person" data-target-id="${p.id}" title="Suggest photo, LinkedIn, or date update">
                            <i class="fas fa-pen" aria-hidden="true"></i> Edit
                        </button>
                        <button type="button" class="copy-link-btn" id="copy-person-link" data-person-id="${p.id}" title="Copy direct link to ${escapeHtml(p.name)}">
                            <i class="fas fa-link" aria-hidden="true"></i> <span>Copy Link</span>
                        </button>
                    </div>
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

    /* ============================================================
       Full 424-Node Interactive SVG Tree Map (Pan, Zoom, Lineage)
       ============================================================ */
    let ftState = {
        built: false,
        positions: new Map(),
        treeW: 2600,
        treeH: 7000,
        scale: 0.75,
        tx: 40,
        ty: 40
    };

    function buildFullTreeMap(rootId) {
        if (ftState.built) return;
        const svg = document.getElementById('fulltree-svg');
        const stage = document.getElementById('fulltree-stage');
        const datalist = document.getElementById('fulltree-datalist');
        if (!svg || !stage) return;

        // Populate search datalist with all connected named people
        const NODE_W = 158;
        const NODE_H = 34;
        const COL_STEP = 205;
        const ROW_STEP = 40;
        const PAD_X = 36;
        const PAD_Y = 36;

        let nextLeafY = 0;
        const positions = new Map();
        const edgesList = [];
        const visited = new Set();

        function layout(id, depth) {
            if (visited.has(id)) return null;
            visited.add(id);
            const p = byId.get(id);
            if (!p) return null;

            const x = PAD_X + depth * COL_STEP;
            const childYs = [];
            for (const cid of p.children) {
                const cy = layout(cid, depth + 1);
                if (cy !== null) {
                    childYs.push(cy);
                    edgesList.push({ from: id, to: cid });
                }
            }

            let y;
            if (!childYs.length) {
                y = PAD_Y + nextLeafY * ROW_STEP;
                nextLeafY += 1;
            } else {
                y = (childYs[0] + childYs[childYs.length - 1]) / 2;
            }

            positions.set(id, { x, y, depth });
            return y;
        }

        layout(rootId, 0);

        let maxX = 0;
        let maxY = 0;
        for (const pos of positions.values()) {
            if (pos.x + NODE_W > maxX) maxX = pos.x + NODE_W;
            if (pos.y + NODE_H > maxY) maxY = pos.y + NODE_H;
        }

        ftState.positions = positions;
        ftState.treeW = maxX + PAD_X;
        ftState.treeH = maxY + PAD_Y;
        ftState.built = true;

        if (datalist) {
            datalist.innerHTML = Array.from(positions.keys())
                .map((id) => byId.get(id))
                .filter((p) => p && p.name !== '(Unnamed)')
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((p) => {
                    const yrs = formatYears(p);
                    const label = yrs ? `${p.name} (${yrs}) [#${p.id}]` : `${p.name} [#${p.id}]`;
                    return `<option value="${escapeHtml(label)}"></option>`;
                })
                .join('');
        }

        // Generation header labels along the top
        let maxDepth = 0;
        for (const pos of positions.values()) if (pos.depth > maxDepth) maxDepth = pos.depth;
        let genHeaders = '';
        for (let d = 0; d <= maxDepth; d++) {
            const gx = PAD_X + d * COL_STEP + NODE_W / 2;
            genHeaders += `<text x="${gx}" y="18" text-anchor="middle" font-size="10.5" font-weight="700" fill="#8b949e" letter-spacing="0.06em">GEN ${d + 1}</text>`;
        }

        const edgesSvg = edgesList
            .map(({ from, to }) => {
                const a = positions.get(from);
                const b = positions.get(to);
                const x1 = a.x + NODE_W;
                const y1 = a.y + NODE_H / 2;
                const x2 = b.x;
                const y2 = b.y + NODE_H / 2;
                const mx = (x1 + x2) / 2;
                return `<path class="ft-edge" data-from="${from}" data-to="${to}" d="M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}" fill="none"/>`;
            })
            .join('');

        const nodesSvg = Array.from(positions.entries())
            .map(([id, pos]) => {
                const p = byId.get(id);
                const yrs = formatYears(p);
                const textY = yrs ? pos.y + 15 : pos.y + 21;
                return `
                    <g class="ft-node" data-ft-id="${id}" role="button" tabindex="0">
                        <rect x="${pos.x}" y="${pos.y}" width="${NODE_W}" height="${NODE_H}" rx="7"/>
                        <text class="ft-name" x="${pos.x + 9}" y="${textY}">${escapeHtml(truncateLabel(p.name, 20))}</text>
                        ${yrs ? `<text class="ft-yrs" x="${pos.x + 9}" y="${pos.y + 27}">${escapeHtml(yrs)}</text>` : ''}
                    </g>
                `;
            })
            .join('');

        svg.innerHTML = `<g id="fulltree-viewport">${genHeaders}<g class="ft-edges-layer">${edgesSvg}</g><g class="ft-nodes-layer">${nodesSvg}</g></g>`;

        const zoomLabel = document.getElementById('ft-zoom-label');

        function applyTransform() {
            const vp = document.getElementById('fulltree-viewport');
            if (vp) vp.setAttribute('transform', `translate(${ftState.tx.toFixed(1)}, ${ftState.ty.toFixed(1)}) scale(${ftState.scale.toFixed(3)})`);
            if (zoomLabel) zoomLabel.textContent = `${Math.round(ftState.scale * 100)}%`;
        }

        function setZoom(newScale, cx, cy) {
            const rect = stage.getBoundingClientRect();
            const px = cx !== undefined ? cx : rect.width / 2;
            const py = cy !== undefined ? cy : rect.height / 2;
            const clamped = Math.max(0.12, Math.min(1.8, newScale));
            const factor = clamped / ftState.scale;
            ftState.tx = px - (px - ftState.tx) * factor;
            ftState.ty = py - (py - ftState.ty) * factor;
            ftState.scale = clamped;
            applyTransform();
        }

        function flyToNode(id, targetScale) {
            const pos = positions.get(id);
            if (!pos) return;
            const rect = stage.getBoundingClientRect();
            const w = rect.width || 900;
            const h = rect.height || 600;
            if (targetScale) ftState.scale = targetScale;
            ftState.tx = w / 2 - (pos.x + NODE_W / 2) * ftState.scale;
            ftState.ty = h / 2 - (pos.y + NODE_H / 2) * ftState.scale;
            applyTransform();
        }

        function fitAll() {
            const rect = stage.getBoundingClientRect();
            const w = rect.width || 900;
            const h = rect.height || 600;
            const s = Math.min((w - 32) / ftState.treeW, (h - 32) / ftState.treeH);
            ftState.scale = Math.max(0.12, Math.min(1, s));
            ftState.tx = (w - ftState.treeW * ftState.scale) / 2;
            ftState.ty = (h - ftState.treeH * ftState.scale) / 2;
            applyTransform();
        }

        function highlightLineage(id) {
            selectedId = id;
            const ancestors = getAncestors(id);
            const ancIds = new Set(ancestors.map((a) => a.id));

            svg.querySelectorAll('.ft-node.is-lineage, .ft-node.is-selected').forEach((el) => {
                el.classList.remove('is-lineage', 'is-selected');
            });
            svg.querySelectorAll('.ft-edge.is-lineage').forEach((el) => {
                el.classList.remove('is-lineage');
            });

            ancIds.forEach((aid) => {
                const n = svg.querySelector(`.ft-node[data-ft-id="${aid}"]`);
                if (n) n.classList.add(aid === id ? 'is-selected' : 'is-lineage');
            });

            for (let i = 0; i < ancestors.length - 1; i++) {
                const e = svg.querySelector(`.ft-edge[data-from="${ancestors[i].id}"][data-to="${ancestors[i + 1].id}"]`);
                if (e) e.classList.add('is-lineage');
            }

            // Update floating HUD card
            const hud = document.getElementById('fulltree-hud');
            const p = byId.get(id);
            if (hud && p) {
                const yrs = formatYears(p);
                const desc = countDescendants(id);
                hud.innerHTML = `
                    <div class="ft-hud-info">
                        <strong>${escapeHtml(p.name)}</strong>
                        <span>Gen ${ancestors.length}${yrs ? ' · ' + escapeHtml(yrs) : ''}${desc ? ` · ${desc} descendants` : ''}</span>
                    </div>
                    <button type="button" class="pano-btn pano-btn-accent" data-open-profile="${p.id}">Open Profile</button>
                `;
            }
        }

        // Expose helpers
        window._ftFocusPerson = (id, scale = 0.85) => {
            if (!positions.has(id)) id = rootId;
            highlightLineage(id);
            flyToNode(id, scale);
        };

        // Drag to pan
        let dragging = false;
        let moved = false;
        let sx = 0;
        let sy = 0;
        let stx = 0;
        let sty = 0;

        stage.addEventListener('mousedown', (e) => {
            if (e.target.closest('.fulltree-hud')) return;
            dragging = true;
            moved = false;
            stage.classList.add('is-dragging');
            sx = e.clientX;
            sy = e.clientY;
            stx = ftState.tx;
            sty = ftState.ty;
        });

        window.addEventListener('mousemove', (e) => {
            if (!dragging) return;
            const dx = e.clientX - sx;
            const dy = e.clientY - sy;
            if (Math.abs(dx) > 4 || Math.abs(dy) > 4) moved = true;
            ftState.tx = stx + dx;
            ftState.ty = sty + dy;
            applyTransform();
        });

        window.addEventListener('mouseup', () => {
            dragging = false;
            stage.classList.remove('is-dragging');
        });

        // Wheel zoom
        stage.addEventListener('wheel', (e) => {
            e.preventDefault();
            const rect = stage.getBoundingClientRect();
            const factor = e.deltaY < 0 ? 1.15 : 0.87;
            setZoom(ftState.scale * factor, e.clientX - rect.left, e.clientY - rect.top);
        }, { passive: false });

        // Click node to highlight lineage
        svg.addEventListener('click', (e) => {
            if (moved) return;
            const node = e.target.closest('.ft-node');
            if (!node) return;
            const id = Number(node.dataset.ftId);
            highlightLineage(id);
            renderPersonDetail(id);
        });

        // Toolbar buttons
        document.getElementById('ft-zoom-in').addEventListener('click', () => setZoom(ftState.scale * 1.25));
        document.getElementById('ft-zoom-out').addEventListener('click', () => setZoom(ftState.scale * 0.8));
        document.getElementById('ft-fit-all').addEventListener('click', fitAll);
        document.getElementById('ft-center-selected').addEventListener('click', () => window._ftFocusPerson(selectedId, 0.85));

        // Search & fly to person
        const ftSearch = document.getElementById('fulltree-search');
        if (ftSearch) {
            ftSearch.addEventListener('change', () => {
                const val = ftSearch.value.trim();
                const idMatch = val.match(/\[#(\d+)\]/);
                let targetId = idMatch ? Number(idMatch[1]) : null;
                if (!targetId && val) {
                    const lower = val.toLowerCase();
                    const hit = allPeople.find((p) => positions.has(p.id) && p.name.toLowerCase().includes(lower));
                    if (hit) targetId = hit.id;
                }
                if (targetId && positions.has(targetId)) {
                    window._ftFocusPerson(targetId, 0.9);
                    renderPersonDetail(targetId);
                }
            });
        }
    }

    function switchToTab(target) {
        const tabs = document.querySelectorAll('.ancestry-tab');
        const panels = {
            explorer: document.getElementById('tab-explorer'),
            fulltree: document.getElementById('tab-fulltree'),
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
        if (target === 'fulltree') {
            buildFullTreeMap(1);
            requestAnimationFrame(() => {
                if (window._ftFocusPerson) window._ftFocusPerson(selectedId, 0.8);
            });
        }
        if (target === 'scrolls' && window._initScrollPanorama) {
            requestAnimationFrame(window._initScrollPanorama);
        }
    }

    function setupTabs() {
        document.querySelectorAll('.ancestry-tab').forEach((tab) => {
            tab.addEventListener('click', () => switchToTab(tab.dataset.tab));
        });
    }

    /* ============================================================
       Moderated Family Contribution Modal (Firestore Write-Only Queue)
       ============================================================ */
    const FIRESTORE_QUEUE_URL =
        'https://firestore.googleapis.com/v1/projects/housememoir/databases/(default)/documents/ancestry_submissions';

    let pendingPhotoDataUrl = '';

    function resizePhotoToWebp(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
                const img = new Image();
                img.onload = () => {
                    const size = 320;
                    const canvas = document.createElement('canvas');
                    canvas.width = size;
                    canvas.height = size;
                    const ctx = canvas.getContext('2d');
                    const side = Math.min(img.width, img.height);
                    const sx = (img.width - side) / 2;
                    const sy = (img.height - side) / 2;
                    ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
                    let out = canvas.toDataURL('image/webp', 0.8);
                    if (!out.startsWith('data:image/webp')) {
                        out = canvas.toDataURL('image/jpeg', 0.8);
                    }
                    resolve(out);
                };
                img.onerror = reject;
                img.src = reader.result;
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    function openContribModal(mode, targetId) {
        const modal = document.getElementById('contrib-modal');
        const p = byId.get(targetId);
        if (!modal || !p) return;

        const form = document.getElementById('contrib-form');
        const statusEl = document.getElementById('contrib-status');
        const previewEl = document.getElementById('contrib-photo-preview');
        form.reset();
        pendingPhotoDataUrl = '';
        statusEl.classList.add('hide');
        statusEl.className = 'contrib-status hide';
        previewEl.innerHTML = '<i class="fas fa-user" aria-hidden="true"></i>';

        document.getElementById('contrib-mode').value = mode;
        document.getElementById('contrib-target-id').value = String(targetId);

        if (mode === 'add_child') {
            document.getElementById('contrib-title').textContent = 'Add a Descendant';
            document.getElementById('contrib-context').textContent = `Adding a child under ${p.name} — reviewed by Kanhar before appearing on the live tree.`;
        } else {
            document.getElementById('contrib-title').textContent = `Suggest Edit for ${p.name}`;
            document.getElementById('contrib-context').textContent = 'Add a photo, LinkedIn profile, dates, or location — reviewed before publishing.';
            document.getElementById('contrib-name').value = p.name === '(Unnamed)' ? '' : p.name;
            document.getElementById('contrib-born').value = p.born || '';
            document.getElementById('contrib-died').value = p.died || '';
            document.getElementById('contrib-ref').value = p.ref || '';
            document.getElementById('contrib-profile').value = p.profileUrl || '';
            if (p.photo) {
                previewEl.innerHTML = `<img src="${escapeHtml(p.photo)}" alt="">`;
            }
        }

        modal.classList.remove('hide');
        document.body.style.overflow = 'hidden';
        document.getElementById('contrib-name').focus();
    }

    function closeContribModal() {
        const modal = document.getElementById('contrib-modal');
        if (!modal) return;
        modal.classList.add('hide');
        document.body.style.overflow = '';
    }

    function setupContribModal() {
        const modal = document.getElementById('contrib-modal');
        const form = document.getElementById('contrib-form');
        const photoInput = document.getElementById('contrib-photo');
        const previewEl = document.getElementById('contrib-photo-preview');
        const statusEl = document.getElementById('contrib-status');
        const submitBtn = document.getElementById('contrib-submit-btn');
        if (!modal || !form) return;

        document.addEventListener('click', (e) => {
            const trigger = e.target.closest('[data-open-contrib]');
            if (trigger) {
                openContribModal(trigger.dataset.openContrib, Number(trigger.dataset.targetId));
                return;
            }
            if (e.target.closest('[data-close-contrib]')) {
                closeContribModal();
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && !modal.classList.contains('hide')) {
                closeContribModal();
            }
        });

        photoInput.addEventListener('change', async () => {
            const file = photoInput.files && photoInput.files[0];
            if (!file) {
                pendingPhotoDataUrl = '';
                previewEl.innerHTML = '<i class="fas fa-user" aria-hidden="true"></i>';
                return;
            }
            try {
                pendingPhotoDataUrl = await resizePhotoToWebp(file);
                previewEl.innerHTML = `<img src="${pendingPhotoDataUrl}" alt="Preview">`;
            } catch {
                pendingPhotoDataUrl = '';
            }
        });

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            statusEl.className = 'contrib-status hide';
            submitBtn.disabled = true;
            submitBtn.textContent = 'Submitting...';

            const fields = {
                mode: { stringValue: document.getElementById('contrib-mode').value },
                targetId: { integerValue: String(document.getElementById('contrib-target-id').value) },
                name: { stringValue: document.getElementById('contrib-name').value.trim() },
                born: { stringValue: document.getElementById('contrib-born').value.trim() },
                died: { stringValue: document.getElementById('contrib-died').value.trim() },
                ref: { stringValue: document.getElementById('contrib-ref').value.trim() },
                profileUrl: { stringValue: document.getElementById('contrib-profile').value.trim() },
                submittedBy: { stringValue: document.getElementById('contrib-by').value.trim() },
                contact: { stringValue: document.getElementById('contrib-contact').value.trim() },
                status: { stringValue: 'pending' },
                createdAt: { stringValue: new Date().toISOString() }
            };
            if (pendingPhotoDataUrl) {
                fields.photoDataUrl = { stringValue: pendingPhotoDataUrl };
            }

            try {
                const res = await fetch(FIRESTORE_QUEUE_URL, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ fields })
                });
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                statusEl.textContent = 'Thank you! Your submission has been queued for review and will appear on the tree once approved.';
                statusEl.className = 'contrib-status is-success';
                form.reset();
                pendingPhotoDataUrl = '';
                previewEl.innerHTML = '<i class="fas fa-user" aria-hidden="true"></i>';
            } catch {
                statusEl.textContent = 'Could not submit right now. Please check your connection and try again.';
                statusEl.className = 'contrib-status is-error';
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Submit for Review';
            }
        });
    }

    async function init() {
        setupTabs();
        setupPanoramaViewer();
        setupContribModal();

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
            const openProfile = e.target.closest('[data-open-profile]');
            if (openProfile) {
                const id = Number(openProfile.dataset.openProfile);
                if (byId.has(id)) {
                    switchToTab('explorer');
                    renderPersonDetail(id);
                }
                return;
            }
            const openFt = e.target.closest('[data-open-fulltree]');
            if (openFt) {
                selectedId = Number(openFt.dataset.openFulltree);
                switchToTab('fulltree');
                return;
            }
            const jumpBtn = e.target.closest('[data-jump-person]');
            if (!jumpBtn) return;
            const id = Number(jumpBtn.dataset.jumpPerson);
            if (!byId.has(id)) return;
            const activeTab = document.querySelector('.ancestry-tab.is-active')?.dataset.tab;
            if (activeTab === 'fulltree' && window._ftFocusPerson) {
                renderPersonDetail(id);
                window._ftFocusPerson(id, 0.85);
            } else {
                switchToTab('explorer');
                renderPersonDetail(id);
                document.getElementById('ancestry-detail').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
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
