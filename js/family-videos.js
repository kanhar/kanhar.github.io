(function () {
    'use strict';

    const PAGE = 'family-videos.html';
    const INDEX_URL = 'data/family-videos/index.json';
    const GROUP_PREFIX = 'data/family-videos/';

    const GOOGLE_CLIENT_ID = '448945402803-l3k3pis23bjsiooete2uf5lpq1pde6q2.apps.googleusercontent.com';
    const SIGNER_URL = 'https://family-video-signer-448945402803.us-west1.run.app/sign';
    const TOKEN_STORAGE_KEY = 'campo_family_video_id_token';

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

    function getStoredToken() {
        try {
            return sessionStorage.getItem(TOKEN_STORAGE_KEY) || '';
        } catch (_) {
            return '';
        }
    }

    function setStoredToken(token) {
        try {
            if (token) sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
            else sessionStorage.removeItem(TOKEN_STORAGE_KEY);
        } catch (_) {}
    }

    function waitForGsi(callback, attempts = 0) {
        if (window.google && window.google.accounts && window.google.accounts.id) {
            callback();
        } else if (attempts < 50) {
            setTimeout(() => waitForGsi(callback, attempts + 1), 150);
        }
    }

    function setupVideoGate(descEl, name, item, masonry) {
        let activeVideoEl = null;

        function bindThumbClicks() {
            const thumbs = item.Thumbs || [];
            const lightboxItems = thumbs.map((t) => ({
                src: t.src,
                isVideo: false,
                alt: `${name} (${t.label})`
            }));

            masonry.querySelectorAll('.family-thumb-item').forEach((a, idx) => {
                a.addEventListener('click', (e) => {
                    e.preventDefault();
                    if (activeVideoEl) {
                        const sec = Number(a.dataset.time || 0);
                        activeVideoEl.currentTime = sec;
                        activeVideoEl.play().catch(() => {});
                        activeVideoEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    } else {
                        SiteGallery.openLightbox(lightboxItems, idx);
                    }
                });
            });
        }

        function renderSignedOut(statusMsg, isError) {
            activeVideoEl = null;
            const statusHtml = statusMsg
                ? `<p class="video-gate-status${isError ? ' is-error' : ''}">${escapeHtml(statusMsg)}</p>`
                : '';
            descEl.innerHTML = `
                <div class="video-gate-card">
                    <div class="video-gate-info">
                        <div class="video-gate-title">
                            <i class="fas fa-lock" aria-hidden="true"></i>
                            <span>Full Video — ${escapeHtml(item.Duration || '')} (${escapeHtml(String(item.SizeMB || ''))} MB)</span>
                        </div>
                        <p class="video-gate-sub">
                            Sign in with an approved Google account to stream this home movie and jump directly to any scene thumbnail below.
                        </p>
                        ${statusHtml}
                    </div>
                    <div id="gsi-btn-slot" class="gsi-btn-slot"></div>
                </div>
            `;

            waitForGsi(() => {
                window.google.accounts.id.initialize({
                    client_id: GOOGLE_CLIENT_ID,
                    callback: (response) => {
                        if (response && response.credential) {
                            setStoredToken(response.credential);
                            requestSignedVideo(response.credential);
                        }
                    }
                });
                const slot = document.getElementById('gsi-btn-slot');
                if (slot) {
                    window.google.accounts.id.renderButton(slot, {
                        theme: 'outline',
                        size: 'large',
                        text: 'signin_with',
                        shape: 'rectangular'
                    });
                }
            });
        }

        function renderPlayer(signedUrl, email) {
            descEl.innerHTML = `
                <div class="family-player-wrap">
                    <div class="family-player-bar">
                        <span class="family-player-meta">
                            <i class="fas fa-unlock" aria-hidden="true"></i>
                            Signed in as <strong>${escapeHtml(email)}</strong> &middot; ${escapeHtml(item.Duration || '')} &middot; Click any thumbnail below to jump to that moment
                        </span>
                        <button type="button" id="family-signout-btn" class="family-signout-btn">Sign out</button>
                    </div>
                    <video id="family-video-player" class="family-video-player" controls playsinline preload="metadata" poster="${escapeHtml(item.Cover || '')}">
                        <source src="${escapeHtml(signedUrl)}" type="video/mp4">
                    </video>
                </div>
            `;

            activeVideoEl = document.getElementById('family-video-player');
            const signOutBtn = document.getElementById('family-signout-btn');
            if (signOutBtn) {
                signOutBtn.addEventListener('click', () => {
                    setStoredToken('');
                    if (window.google && window.google.accounts && window.google.accounts.id) {
                        window.google.accounts.id.disableAutoSelect();
                    }
                    renderSignedOut('Signed out.', false);
                });
            }
        }

        async function requestSignedVideo(credential) {
            descEl.innerHTML = `
                <div class="video-gate-card">
                    <div class="video-gate-info">
                        <div class="video-gate-title">
                            <i class="fas fa-spinner fa-spin" aria-hidden="true"></i>
                            <span>Unlocking ${escapeHtml(name)}…</span>
                        </div>
                        <p class="video-gate-sub">Verifying your Google account and preparing secure video stream…</p>
                    </div>
                </div>
            `;

            try {
                const res = await fetch(SIGNER_URL, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ credential, file: item.File })
                });
                const data = await res.json().catch(() => ({}));

                if (res.ok && data.url) {
                    renderPlayer(data.url, data.email || 'family member');
                    return;
                }

                if (res.status === 401) {
                    setStoredToken('');
                    renderSignedOut('Your Google sign-in session expired. Please sign in again.', false);
                    return;
                }

                if (res.status === 403) {
                    setStoredToken('');
                    renderSignedOut(data.message || 'This Google account is not on the family access list.', true);
                    return;
                }

                renderSignedOut(data.error || `Unable to load video (HTTP ${res.status}).`, true);
            } catch (_) {
                renderSignedOut('Could not reach the video authentication service. Please try again.', true);
            }
        }

        bindThumbClicks();

        const existingToken = getStoredToken();
        if (existingToken) {
            requestSignedVideo(existingToken);
        } else {
            renderSignedOut('', false);
        }
    }

    async function init() {
        const params = new URLSearchParams(window.location.search);
        const levelA = params.get('levelA');
        const levelB = params.get('levelB');

        const parentSection = document.getElementById('parent');
        const leafSection = document.getElementById('generic-container');

        if (!levelA) {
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

        if (descEl) {
            setupVideoGate(descEl, name, item, masonry);
        }
    }

    init();
})();
