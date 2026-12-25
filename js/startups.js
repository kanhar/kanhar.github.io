(function () {
    'use strict';

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    async function init() {
        const grid = document.getElementById('startups-grid');
        if (!grid) return;

        try {
            const res = await fetch('data/startups.json');
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const startups = await res.json();

            grid.innerHTML = startups
                .map((s) => {
                    const accent = s.accent || '#e11d48';
                    const tagsHtml = (s.tags || [])
                        .map((t) => `<span class="startup-tag">${escapeHtml(t)}</span>`)
                        .join('');
                    const secondaryBtn = s.secondaryUrl
                        ? `<a href="${s.secondaryUrl}" target="_blank" rel="noopener noreferrer" class="startup-btn startup-btn-secondary">${escapeHtml(s.secondaryLabel || 'Demo')} <i class="fas fa-arrow-up-right-from-square" aria-hidden="true"></i></a>`
                        : '';
                    return `
                        <article class="startup-card" style="--startup-accent: ${accent}">
                            <div class="startup-banner">
                                <div class="startup-icon"><i class="${escapeHtml(s.icon || 'fas fa-rocket')}" aria-hidden="true"></i></div>
                                <span class="startup-status">${escapeHtml(s.status || 'Live')}</span>
                            </div>
                            <div class="startup-body">
                                <h2 class="startup-name">
                                    <a href="${s.url}" target="_blank" rel="noopener noreferrer">${escapeHtml(s.name)}</a>
                                </h2>
                                <p class="startup-tagline">${escapeHtml(s.tagline || '')}</p>
                                <p class="startup-desc">${escapeHtml(s.description || '')}</p>
                                <div class="startup-tags">${tagsHtml}</div>
                                <div class="startup-actions">
                                    <a href="${s.url}" target="_blank" rel="noopener noreferrer" class="startup-btn startup-btn-primary">
                                        Visit ${escapeHtml(s.urlLabel || 'Site')} <i class="fas fa-external-link-alt" aria-hidden="true"></i>
                                    </a>
                                    ${secondaryBtn}
                                </div>
                            </div>
                        </article>
                    `;
                })
                .join('');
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
