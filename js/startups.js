(function () {
    'use strict';

    let allStartups = [];
    let activeFilter = 'all';

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function renderMiniVisual(s) {
        if (s.id === 'health-matrix') {
            return `
                <svg class="startup-mini-svg" viewBox="0 0 260 64" aria-hidden="true">
                    <rect x="0" y="28" width="260" height="22" rx="4" fill="rgba(16,185,129,0.22)"/>
                    <path d="M 8 18 L 58 24 L 112 31 L 164 38 L 214 42 L 252 44" fill="none" stroke="#34d399" stroke-width="2.5" stroke-linecap="round"/>
                    <circle cx="252" cy="44" r="4" fill="#34d399"/>
                    <text x="10" y="13" fill="rgba(255,255,255,0.72)" font-size="9.5" font-family="sans-serif" font-weight="700">ApoB TREND · OPTIMAL ZONE</text>
                </svg>
            `;
        }
        if (s.id === 'housememoir') {
            return `
                <svg class="startup-mini-svg" viewBox="0 0 260 64" aria-hidden="true">
                    <rect x="8" y="8" width="44" height="48" rx="4" fill="rgba(255,255,255,0.16)" stroke="rgba(255,255,255,0.35)" stroke-width="1.2"/>
                    <line x1="16" y1="8" x2="16" y2="56" stroke="rgba(255,255,255,0.35)" stroke-width="1.2"/>
                    <rect x="64" y="14" width="128" height="8" rx="3" fill="rgba(255,255,255,0.3)"/>
                    <rect x="64" y="28" width="168" height="6" rx="3" fill="rgba(255,255,255,0.16)"/>
                    <rect x="64" y="40" width="142" height="6" rx="3" fill="rgba(255,255,255,0.16)"/>
                </svg>
            `;
        }
        return `
            <svg class="startup-mini-svg" viewBox="0 0 260 64" aria-hidden="true">
                <rect x="8" y="10" width="110" height="44" rx="6" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.22)"/>
                <text x="20" y="29" fill="rgba(255,255,255,0.75)" font-size="9" font-family="sans-serif" font-weight="700">RECORD AUDIT</text>
                <text x="20" y="44" fill="#5eead4" font-size="11" font-family="sans-serif" font-weight="700">✓ VERIFIED</text>
                <rect x="130" y="16" width="118" height="7" rx="3" fill="rgba(255,255,255,0.26)"/>
                <rect x="130" y="30" width="96" height="6" rx="3" fill="rgba(255,255,255,0.15)"/>
                <rect x="130" y="42" width="110" height="6" rx="3" fill="rgba(255,255,255,0.15)"/>
            </svg>
        `;
    }

    function renderFilters() {
        const el = document.getElementById('startups-filters');
        if (!el) return;
        const statuses = ['all', ...new Set(allStartups.map((s) => s.status))];
        el.innerHTML = statuses
            .map((st) => {
                const count = st === 'all' ? allStartups.length : allStartups.filter((s) => s.status === st).length;
                const label = st === 'all' ? 'All' : st;
                const active = st === activeFilter ? ' is-active' : '';
                return `<button type="button" class="startup-filter-pill${active}" data-status="${escapeHtml(st)}">${escapeHtml(label)} <span>${count}</span></button>`;
            })
            .join('');
    }

    function renderGrid() {
        const grid = document.getElementById('startups-grid');
        if (!grid) return;

        const list = activeFilter === 'all'
            ? allStartups
            : allStartups.filter((s) => s.status === activeFilter);

        grid.innerHTML = list
            .map((s) => {
                const accent = s.accent || '#e11d48';
                const statusClass = s.status.toLowerCase().includes('beta') ? 'is-beta' : 'is-live';
                const tagsHtml = (s.tags || [])
                    .map((t) => `<span class="startup-tag">${escapeHtml(t)}</span>`)
                    .join('');
                const secondaryLink = s.secondaryUrl
                    ? `<a href="${s.secondaryUrl}" target="_blank" rel="noopener noreferrer" class="startup-demo-link">${escapeHtml(s.secondaryLabel || 'Demo')} <i class="fas fa-arrow-right" aria-hidden="true"></i></a>`
                    : `<span class="startup-domain-note">${escapeHtml(s.domain || '')}</span>`;

                return `
                    <article class="startup-card" style="--startup-accent: ${accent}">
                        <a href="${s.url}" target="_blank" rel="noopener noreferrer" class="startup-banner" aria-label="Open ${escapeHtml(s.name)}">
                            <div class="startup-banner-top">
                                <div class="startup-icon"><i class="${escapeHtml(s.icon || 'fas fa-rocket')}" aria-hidden="true"></i></div>
                                <span class="startup-status ${statusClass}"><i class="status-dot" aria-hidden="true"></i> ${escapeHtml(s.status || 'Live')}</span>
                            </div>
                            ${renderMiniVisual(s)}
                        </a>
                        <div class="startup-body">
                            <div class="startup-header-block">
                                <h2 class="startup-name">
                                    <a href="${s.url}" target="_blank" rel="noopener noreferrer">${escapeHtml(s.name)}</a>
                                </h2>
                                <p class="startup-tagline">${escapeHtml(s.tagline || '')}</p>
                            </div>
                            <p class="startup-desc">${escapeHtml(s.description || '')}</p>
                            ${s.highlight ? `<div class="startup-highlight"><i class="fas fa-sparkles" aria-hidden="true"></i> ${escapeHtml(s.highlight)}</div>` : ''}
                            <div class="startup-tags">${tagsHtml}</div>
                        </div>
                        <footer class="startup-footer">
                            <a href="${s.url}" target="_blank" rel="noopener noreferrer" class="startup-btn-primary">
                                ${escapeHtml(s.urlLabel || 'Visit Site')} <i class="fas fa-external-link-alt" aria-hidden="true"></i>
                            </a>
                            ${secondaryLink}
                        </footer>
                    </article>
                `;
            })
            .join('');
    }

    async function init() {
        const grid = document.getElementById('startups-grid');
        if (!grid) return;

        try {
            const res = await fetch('data/startups.json');
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            allStartups = await res.json();
            renderFilters();
            renderGrid();

            const filtersEl = document.getElementById('startups-filters');
            if (filtersEl) {
                filtersEl.addEventListener('click', (e) => {
                    const btn = e.target.closest('[data-status]');
                    if (!btn) return;
                    activeFilter = btn.dataset.status;
                    renderFilters();
                    renderGrid();
                });
            }
        } catch {
            grid.innerHTML = `<p class="empty-state">Unable to load startups list.</p>`;
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
