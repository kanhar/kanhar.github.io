(function () {
    'use strict';

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function buildUrl(page, params) {
        const qs = new URLSearchParams();
        Object.entries(params).forEach(([k, v]) => {
            if (v != null && v !== '') qs.set(k, v);
        });
        const str = qs.toString();
        return str ? `${page}?${str}` : page;
    }

    function renderBreadcrumbs(page, rootLabel, levelA, levelB) {
        const parts = [`<a href="${page}">${escapeHtml(rootLabel)}</a>`];
        if (levelA) {
            parts.push(
                `<a href="${buildUrl(page, { levelA })}">${escapeHtml(levelA)}</a>`
            );
        }
        if (levelA && levelB) {
            parts.push(
                `<span class="crumb-current" aria-current="page">${escapeHtml(levelB)}</span>`
            );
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

    /* ============================================================
       Lightweight Zero-Dependency Lightbox (Images + MP4 Videos)
       ============================================================ */
    let lightboxEl = null;
    let lightboxItems = [];
    let lightboxIndex = 0;

    function ensureLightbox() {
        if (lightboxEl) return lightboxEl;
        const el = document.createElement('div');
        el.id = 'site-lightbox';
        el.className = 'lightbox';
        el.setAttribute('role', 'dialog');
        el.setAttribute('aria-modal', 'true');
        el.setAttribute('aria-label', 'Media viewer');
        el.innerHTML = `
            <div class="lightbox-backdrop"></div>
            <button type="button" class="lightbox-btn lightbox-close" aria-label="Close viewer">&times;</button>
            <button type="button" class="lightbox-btn lightbox-prev" aria-label="Previous item">&#8249;</button>
            <button type="button" class="lightbox-btn lightbox-next" aria-label="Next item">&#8250;</button>
            <div class="lightbox-stage"></div>
            <div class="lightbox-counter"></div>
        `;
        document.body.appendChild(el);

        el.querySelector('.lightbox-backdrop').addEventListener('click', closeLightbox);
        el.querySelector('.lightbox-close').addEventListener('click', closeLightbox);
        el.querySelector('.lightbox-prev').addEventListener('click', () => stepLightbox(-1));
        el.querySelector('.lightbox-next').addEventListener('click', () => stepLightbox(1));

        document.addEventListener('keydown', (e) => {
            if (!el.classList.contains('is-open')) return;
            if (e.key === 'Escape') closeLightbox();
            else if (e.key === 'ArrowLeft') stepLightbox(-1);
            else if (e.key === 'ArrowRight') stepLightbox(1);
        });

        // Basic touch swipe support
        let touchStartX = 0;
        el.addEventListener('touchstart', (e) => {
            touchStartX = e.changedTouches[0].clientX;
        }, { passive: true });
        el.addEventListener('touchend', (e) => {
            const dx = e.changedTouches[0].clientX - touchStartX;
            if (Math.abs(dx) > 50) stepLightbox(dx < 0 ? 1 : -1);
        }, { passive: true });

        lightboxEl = el;
        return el;
    }

    function openLightbox(items, startIndex) {
        lightboxItems = items;
        lightboxIndex = startIndex;
        const el = ensureLightbox();
        renderLightboxItem();
        el.classList.add('is-open');
        document.body.style.overflow = 'hidden';
    }

    function closeLightbox() {
        if (!lightboxEl) return;
        lightboxEl.classList.remove('is-open');
        lightboxEl.querySelector('.lightbox-stage').innerHTML = '';
        document.body.style.overflow = '';
    }

    function stepLightbox(delta) {
        if (!lightboxItems.length) return;
        lightboxIndex = (lightboxIndex + delta + lightboxItems.length) % lightboxItems.length;
        renderLightboxItem();
    }

    function renderLightboxItem() {
        const el = lightboxEl;
        const stage = el.querySelector('.lightbox-stage');
        const counter = el.querySelector('.lightbox-counter');
        const item = lightboxItems[lightboxIndex];

        if (item.isVideo) {
            const mime = item.src.toLowerCase().endsWith('.webm') ? 'video/webm' : 'video/mp4';
            stage.innerHTML = `
                <video controls autoplay playsinline class="lightbox-media">
                    <source src="${item.src}" type="${mime}">
                </video>
            `;
        } else {
            stage.innerHTML = `<img src="${item.src}" alt="${escapeHtml(item.alt)}" class="lightbox-media">`;
        }

        counter.textContent = `${lightboxIndex + 1} / ${lightboxItems.length}`;
        const showNav = lightboxItems.length > 1;
        el.querySelector('.lightbox-prev').style.display = showNav ? '' : 'none';
        el.querySelector('.lightbox-next').style.display = showNav ? '' : 'none';
    }

    function bindGalleryLightbox(container, title) {
        const links = Array.from(container.querySelectorAll('.masonry-item'));
        const items = links.map((a, idx) => ({
            src: a.getAttribute('href'),
            isVideo: a.dataset.type === 'video',
            alt: `${title} (${idx + 1})`
        }));

        links.forEach((a, idx) => {
            a.addEventListener('click', (e) => {
                e.preventDefault();
                openLightbox(items, idx);
            });
        });
    }

    /* ============================================================
       Home Grid Renderer (index.html)
       ============================================================ */
    function renderHomeGrid({ title, items }) {
        const headerEl = document.querySelector('.generic-header');
        const container = document.querySelector('.generic-leaf-container');
        if (!container) return;

        if (headerEl) headerEl.textContent = title;

        const grid = document.createElement('div');
        grid.className = 'card-grid';
        grid.innerHTML = Object.entries(items)
            .map(([name, info], idx) => {
                const loading = idx < 4 ? 'eager' : 'lazy';
                const isExternal = /^https?:\/\//i.test(info.Link);
                const extAttrs = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
                return `
                    <a href="${info.Link}" class="card-item"${extAttrs}>
                        <div class="card-media">
                            <img src="${info.Images[0]}" alt="${escapeHtml(name)}" loading="${loading}" decoding="async">
                        </div>
                        <div class="card-label">
                            <span>${escapeHtml(name)}</span>
                        </div>
                    </a>
                `;
            })
            .join('');

        container.appendChild(grid);
        enhanceImages(grid);
    }

    /* ============================================================
       3-Level Collection Renderer (travel, food, carpentry)
       ============================================================ */
    function renderCollectionPage({ page, title, groupKey, data }) {
        const params = new URLSearchParams(window.location.search);
        const levelA = params.get('levelA');
        const levelB = params.get('levelB');

        const parentSection = document.getElementById('parent');
        const leafSection = document.getElementById('generic-container');

        const entries = Object.entries(data);

        if (!levelA || !levelB) {
            if (leafSection) leafSection.classList.add('hide');
            const headerEl = parentSection.querySelector('.generic-header');
            const container = parentSection.querySelector('.generic-leaf-container');
            if (headerEl) headerEl.innerHTML = renderBreadcrumbs(page, title, levelA, null);

            let cardsHtml = '';

            if (!levelA) {
                // Level 0: Group by category (Country / Cuisine / etc.)
                const groups = new Map();
                for (const [name, item] of entries) {
                    const group = item[groupKey];
                    if (!groups.has(group)) {
                        groups.set(group, {
                            cover: item.Images[0],
                            count: 0,
                            singleItemName: name
                        });
                    }
                    groups.get(group).count += 1;
                }

                let idx = 0;
                const sortedGroups = Array.from(groups.entries()).sort((a, b) => b[1].count - a[1].count);
                for (const [groupName, meta] of sortedGroups) {
                    const loading = idx < 8 ? 'eager' : 'lazy';
                    const href = buildUrl(page, { levelA: groupName });
                    const badge = meta.count > 1 ? `<small class="card-count">${meta.count}</small>` : '';
                    cardsHtml += `
                        <a href="${href}" class="card-item">
                            <div class="card-media">
                                <img src="${meta.cover}" alt="${escapeHtml(groupName)}" loading="${loading}" decoding="async">
                            </div>
                            <div class="card-label">
                                <span>${escapeHtml(groupName)}</span>${badge}
                            </div>
                        </a>
                    `;
                    idx += 1;
                }
            } else {
                // Level 1: Items within selected category
                const filtered = entries.filter(([, item]) => item[groupKey] === levelA);
                if (!filtered.length) {
                    container.insertAdjacentHTML(
                        'beforeend',
                        `<p class="empty-state">No entries found for "${escapeHtml(levelA)}". <a href="${page}">Back to ${escapeHtml(title)}</a></p>`
                    );
                    return;
                }

                cardsHtml = filtered
                    .sort((a, b) => b[1].Images.length - a[1].Images.length)
                    .map(([name, item], idx) => {
                        const loading = idx < 8 ? 'eager' : 'lazy';
                        const href = buildUrl(page, { levelA, levelB: name });
                        const count = item.Images.length;
                        const badge = count > 1 ? `<small class="card-count">${count}</small>` : '';
                        return `
                            <a href="${href}" class="card-item">
                                <div class="card-media">
                                    <img src="${item.Images[0]}" alt="${escapeHtml(name)}" loading="${loading}" decoding="async">
                                </div>
                                <div class="card-label">
                                    <span>${escapeHtml(name)}</span>${badge}
                                </div>
                            </a>
                        `;
                    })
                    .join('');
            }

            const grid = document.createElement('div');
            grid.className = 'card-grid';
            grid.innerHTML = cardsHtml;
            container.appendChild(grid);
            enhanceImages(grid);
        } else {
            // Level 2: Detail gallery view
            if (parentSection) parentSection.classList.add('hide');
            const headerEl = leafSection.querySelector('.generic-header');
            const descEl = leafSection.querySelector('.generic-description');
            const container = leafSection.querySelector('.generic-leaf-container');

            if (headerEl) headerEl.innerHTML = renderBreadcrumbs(page, title, levelA, levelB);

            const found = entries.find(([name]) => name === levelB);
            if (!found) {
                if (descEl) {
                    descEl.innerHTML = `Entry not found. <a href="${page}">Return to ${escapeHtml(title)}</a>`;
                }
                return;
            }

            const [name, item] = found;
            document.title = `Kanhar Munshi | ${name}`;

            if (descEl) {
                const desc = (item.Desc || '').trim();
                if (desc && desc !== '...') {
                    descEl.innerHTML = desc;
                } else {
                    descEl.classList.add('hide');
                }
            }

            const masonry = document.createElement('div');
            masonry.className = 'masonry-grid';
            masonry.innerHTML = item.Images.map((src, idx) => {
                const isVideo = /\.(mp4|webm)$/i.test(src);
                if (isVideo) {
                    const poster = src.replace(/\.(mp4|webm)$/i, '.poster.webp');
                    const mime = src.toLowerCase().endsWith('.webm') ? 'video/webm' : 'video/mp4';
                    return `
                        <a href="${src}" class="masonry-item masonry-video" data-type="video">
                            <video controls preload="none" playsinline poster="${poster}">
                                <source src="${src}" type="${mime}">
                            </video>
                            <span class="video-badge"><i class="fas fa-play" aria-hidden="true"></i> Video</span>
                        </a>
                    `;
                }
                const loading = idx < 4 ? 'eager' : 'lazy';
                return `
                    <a href="${src}" class="masonry-item" data-type="image">
                        <img src="${src}" alt="${escapeHtml(name)} - photo ${idx + 1}" loading="${loading}" decoding="async">
                    </a>
                `;
            }).join('');

            container.appendChild(masonry);
            enhanceImages(masonry);
            bindGalleryLightbox(masonry, name);
        }
    }

    /* ============================================================
       2-Level Embed Renderer (trails, video)
       ============================================================ */
    function linkifyText(text) {
        return escapeHtml(text).replace(
            /(https?:\/\/[^\s]+)/g,
            '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>'
        );
    }

    function renderEmbedPage({ page, title, data, embedType, parentCrumb }) {
        const params = new URLSearchParams(window.location.search);
        const levelA = params.get('levelA');

        const parentSection = document.getElementById('parent');
        const leafSection = document.getElementById('generic-container');
        const entries = Object.entries(data);

        const prefixCrumb = parentCrumb
            ? `<a href="${parentCrumb.href}">${escapeHtml(parentCrumb.label)}</a><span class="crumb-sep" aria-hidden="true">/</span>`
            : '';

        if (!levelA) {
            if (leafSection) leafSection.classList.add('hide');
            const headerEl = parentSection.querySelector('.generic-header');
            const container = parentSection.querySelector('.generic-leaf-container');
            if (headerEl) headerEl.innerHTML = prefixCrumb + renderBreadcrumbs(page, title, null, null);

            const grid = document.createElement('div');
            grid.className = 'card-grid';
            grid.innerHTML = entries
                .map(([name, item], idx) => {
                    const img = item.image || item.video_image;
                    const loading = idx < 6 ? 'eager' : 'lazy';
                    return `
                        <a href="${buildUrl(page, { levelA: name })}" class="card-item">
                            <div class="card-media">
                                <img src="${img}" alt="${escapeHtml(name)}" loading="${loading}" decoding="async">
                            </div>
                            <div class="card-label">
                                <span>${escapeHtml(name)}</span>
                            </div>
                        </a>
                    `;
                })
                .join('');

            container.appendChild(grid);
            enhanceImages(grid);
        } else {
            if (parentSection) parentSection.classList.add('hide');
            const headerEl = leafSection.querySelector('.generic-header');
            const descEl = leafSection.querySelector('.generic-description');
            const container = leafSection.querySelector('.generic-leaf-container');

            if (headerEl) headerEl.innerHTML = prefixCrumb + renderBreadcrumbs(page, title, levelA, null);

            const found = entries.find(([name]) => name === levelA);
            if (!found) {
                if (descEl) {
                    descEl.innerHTML = `Item not found. <a href="${page}">Return to ${escapeHtml(title)}</a>`;
                }
                return;
            }

            const [name, item] = found;
            document.title = `Kanhar Munshi | ${name}`;
            if (descEl && item.subtitle) {
                descEl.innerHTML = linkifyText(item.subtitle);
            }

            const src = item.url || item.video_url;
            const wrapper = document.createElement('div');
            wrapper.className = embedType === 'video' ? 'embed-frame embed-video' : 'embed-frame embed-map';
            wrapper.innerHTML = `
                <iframe
                    src="${src}"
                    title="${escapeHtml(name)}"
                    loading="lazy"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowfullscreen
                ></iframe>
            `;
            container.appendChild(wrapper);
        }
    }

    function slugify(name) {
        return String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    }

    async function renderAsyncCollectionPage({ page, title, groupKey, indexUrl, groupUrlPrefix }) {
        const params = new URLSearchParams(window.location.search);
        const levelA = params.get('levelA');

        const parentSection = document.getElementById('parent');
        const leafSection = document.getElementById('generic-container');

        if (!levelA) {
            if (leafSection) leafSection.classList.add('hide');
            const headerEl = parentSection.querySelector('.generic-header');
            const container = parentSection.querySelector('.generic-leaf-container');
            if (headerEl) headerEl.innerHTML = renderBreadcrumbs(page, title, null, null);

            try {
                const res = await fetch(indexUrl);
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const groups = await res.json();

                const grid = document.createElement('div');
                grid.className = 'card-grid';
                grid.innerHTML = [...groups]
                    .sort((a, b) => (b.count || 0) - (a.count || 0))
                    .map((g, idx) => {
                        const loading = idx < 8 ? 'eager' : 'lazy';
                        const href = g.href ? g.href : buildUrl(page, { levelA: g.country });
                        const badge = g.count > 1 ? `<small class="card-count">${g.count}</small>` : '';
                        return `
                            <a href="${href}" class="card-item">
                                <div class="card-media">
                                    <img src="${g.cover}" alt="${escapeHtml(g.country)}" loading="${loading}" decoding="async">
                                </div>
                                <div class="card-label">
                                    <span>${escapeHtml(g.country)}</span>${badge}
                                </div>
                            </a>
                        `;
                    })
                    .join('');

                container.appendChild(grid);
                enhanceImages(grid);
            } catch (err) {
                container.insertAdjacentHTML(
                    'beforeend',
                    `<p class="empty-state">Unable to load ${escapeHtml(title.toLowerCase())} data.</p>`
                );
            }
            return;
        }

        // Level 1 or Level 2: fetch only the selected group's JSON file
        const slug = slugify(levelA);
        try {
            const res = await fetch(`${groupUrlPrefix}${slug}.json`);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            renderCollectionPage({ page, title, groupKey, data });
        } catch (err) {
            if (leafSection) leafSection.classList.add('hide');
            const headerEl = parentSection.querySelector('.generic-header');
            const container = parentSection.querySelector('.generic-leaf-container');
            if (headerEl) headerEl.innerHTML = renderBreadcrumbs(page, title, levelA, null);
            container.insertAdjacentHTML(
                'beforeend',
                `<p class="empty-state">No entries found for "${escapeHtml(levelA)}". <a href="${page}">Back to ${escapeHtml(title)}</a></p>`
            );
        }
    }

    window.SiteGallery = {
        renderHomeGrid,
        renderCollectionPage,
        renderAsyncCollectionPage,
        renderEmbedPage,
        openLightbox
    };
})();
