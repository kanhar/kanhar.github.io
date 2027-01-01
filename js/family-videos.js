(function () {
    'use strict';

    const PAGE = 'family-videos.html';
    const INDEX_URL = 'data/family-videos/index.json';
    const GROUP_PREFIX = 'data/family-videos/';

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function buildUrl(params) {
        const qs = new URLSearchParams();
        Object.entries(params).forEach(([k, v]) => {
            if (v != null && v !== '') qs.set(k, v);
        });
        const str = qs.toString();
        return str ? `${PAGE}?${str}` : PAGE;
    }

    function slugify(name) {
        return String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    }

    function renderBreadcrumbs(levelA, levelB) {
        const parts = [
            `<a href="video.html">Video</a>`,
            `<a href="${PAGE}">Family Videos</a>`
        ];
        if (levelA) {
            if (levelB) {
                parts.push(`<a href="${buildUrl({ levelA })}">${escapeHtml(levelA)}</a>`);
                parts.push(`<span class="crumb-current" aria-current="page">${escapeHtml(levelB)}</span>`);
            } else {
                parts.push(`<span class="crumb-current" aria-current="page">${escapeHtml(levelA)}</span>`);
            }
        }
        return parts.join('<span class="crumb-sep" aria-hidden="true">/</span>');
    }

    function enhanceImages(container) {
        container.querySelectorAll('img').forEach((img) => {
            if (img.complete && img.naturalWidth > 0) {
                img.classList.add('is-loaded');
            } else {
                img.addEventListener('load', () => img.classList.add('is-loaded'), { once: true });
                img.addEventListener('error', () => img.classList.add('is-loaded', 'is-error'), { once: true });
            }
        });
    }

    async function init() {
        const params = new URLSearchParams(window.location.search);
        const levelA = params.get('levelA');
        const levelB = params.get('levelB');

        const parentSection = document.getElementById('parent');
        const leafSection = document.getElementById('generic-container');

        if (!levelA) {
            // Level 0: Disc range groups in chronological order
            if (leafSection) leafSection.classList.add('hide');
            const headerEl = parentSection.querySelector('.generic-header');
            const container = parentSection.querySelector('.generic-leaf-container');
            if (headerEl) headerEl.innerHTML = renderBreadcrumbs(null, null);

            try {
                const res = await fetch(INDEX_URL);
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const groups = await res.json();

                const grid = document.createElement('div');
                grid.className = 'card-grid';
                grid.innerHTML = [...groups]
                    .sort((a, b) => (a.order || 0) - (b.order || 0))
                    .map((g, idx) => {
                        const loading = idx < 8 ? 'eager' : 'lazy';
                        const href = buildUrl({ levelA: g.group });
                        return `
                            <a href="${href}" class="card-item">
                                <div class="card-media">
                                    <img src="${g.cover}" alt="${escapeHtml(g.group)}" loading="${loading}" decoding="async">
                                </div>
                                <div class="card-label">
                                    <span>${escapeHtml(g.group)}</span><small class="card-count">${g.count}</small>
                                </div>
                            </a>
                        `;
                    })
                    .join('');
                container.appendChild(grid);
                enhanceImages(grid);
            } catch (_) {
                container.insertAdjacentHTML(
                    'beforeend',
                    `<p class="empty-state">Unable to load family video catalog.</p>`
                );
            }
            return;
        }

        // Fetch selected disc-range group JSON
        const slug = slugify(levelA);
        let groupData;
        try {
            const res = await fetch(`${GROUP_PREFIX}${slug}.json`);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            groupData = await res.json();
        } catch (_) {
            if (leafSection) leafSection.classList.add('hide');
            const headerEl = parentSection.querySelector('.generic-header');
            const container = parentSection.querySelector('.generic-leaf-container');
            if (headerEl) headerEl.innerHTML = renderBreadcrumbs(levelA, null);
            container.insertAdjacentHTML(
                'beforeend',
                `<p class="empty-state">No discs found for "${escapeHtml(levelA)}". <a href="${PAGE}">Back to Family Videos</a></p>`
            );
            return;
        }

        const entries = Object.entries(groupData).sort(
            (a, b) => (a[1].DiscNumber || 0) - (b[1].DiscNumber || 0)
        );

        if (!levelB) {
            // Level 1: Individual discs inside the selected range
            if (leafSection) leafSection.classList.add('hide');
            const headerEl = parentSection.querySelector('.generic-header');
            const container = parentSection.querySelector('.generic-leaf-container');
            if (headerEl) headerEl.innerHTML = renderBreadcrumbs(levelA, null);
            document.title = `Kanhar Munshi | ${levelA}`;

            const grid = document.createElement('div');
            grid.className = 'card-grid';
            grid.innerHTML = entries
                .map(([name, item], idx) => {
                    const loading = idx < 8 ? 'eager' : 'lazy';
                    const href = buildUrl({ levelA, levelB: name });
                    const badge = item.Duration ? `<small class="card-count">${escapeHtml(item.Duration)}</small>` : '';
                    return `
                        <a href="${href}" class="card-item">
                            <div class="card-media">
                                <img src="${item.Cover}" alt="${escapeHtml(name)}" loading="${loading}" decoding="async">
                            </div>
                            <div class="card-label">
                                <span>${escapeHtml(name)}</span>${badge}
                            </div>
                        </a>
                    `;
                })
                .join('');
            container.appendChild(grid);
            enhanceImages(grid);
            return;
        }

        // Level 2: Single disc detail view (SSO video gate + scene thumbnails)
        if (parentSection) parentSection.classList.add('hide');
        const headerEl = leafSection.querySelector('.generic-header');
        const descEl = leafSection.querySelector('.generic-description');
        const container = leafSection.querySelector('.generic-leaf-container');
        if (headerEl) headerEl.innerHTML = renderBreadcrumbs(levelA, levelB);

        const found = entries.find(([name]) => name === levelB);
        if (!found) {
            if (descEl) {
                descEl.innerHTML = `Disc not found. <a href="${buildUrl({ levelA })}">Back to ${escapeHtml(levelA)}</a>`;
            }
            return;
        }

        const [name, item] = found;
        document.title = `Kanhar Munshi | ${name}`;

        if (descEl) {
            descEl.innerHTML = `
                <div class="video-gate-card">
                    <div class="video-gate-info">
                        <div class="video-gate-title">
                            <i class="fas fa-lock" aria-hidden="true"></i>
                            <span>Full Video — ${escapeHtml(item.Duration || '')} (${escapeHtml(String(item.SizeMB || ''))} MB)</span>
                        </div>
                        <p class="video-gate-sub">
                            Scene previews below are public. Full home movie playback is stored privately in Google Cloud Storage and requires approved family Google sign-in.
                        </p>
                    </div>
                    <button type="button" class="video-gate-btn" disabled title="Google SSO video playback coming in Step B">
                        <i class="fab fa-google" aria-hidden="true"></i>
                        <span>Sign in with Google to Watch (Coming Soon)</span>
                    </button>
                </div>
            `;
        }

        const thumbs = item.Thumbs || [];
        const masonry = document.createElement('div');
        masonry.className = 'masonry-grid';
        masonry.innerHTML = thumbs
            .map((t, idx) => {
                const loading = idx < 4 ? 'eager' : 'lazy';
                return `
                    <a href="${t.src}" class="masonry-item family-thumb-item" data-type="image" data-time="${t.time}">
                        <img src="${t.src}" alt="${escapeHtml(name)} at ${escapeHtml(t.label)}" loading="${loading}" decoding="async">
                        <span class="thumb-timestamp">${escapeHtml(t.label)}</span>
                    </a>
                `;
            })
            .join('');

        container.appendChild(masonry);
        enhanceImages(masonry);

        const lightboxItems = thumbs.map((t) => ({
            src: t.src,
            isVideo: false,
            alt: `${name} (${t.label})`
        }));
        masonry.querySelectorAll('.family-thumb-item').forEach((a, idx) => {
            a.addEventListener('click', (e) => {
                e.preventDefault();
                SiteGallery.openLightbox(lightboxItems, idx);
            });
        });
    }

    init();
})();
