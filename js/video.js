(function () {
    'use strict';

    const WEDDING_DATA = {
        "Spillian 10.19.2019": {
            "subtitle": "Kanhar Munshi & Carolyn Dawn Campo, Fleischmanns, NY",
            "video_url": "https://www.youtube.com/embed/YvGxuIvkIo4",
            "video_image": "img/videoSpillianShort.jpg"
        },
        "Calcutta 02.19.2020": {
            "subtitle": "Kanhar Munshi & Carolyn Dawn Campo, Calcutta, India",
            "video_url": "https://www.youtube.com/embed/OljW9di0_TY",
            "video_image": "img/videoCalcuttaPreview.jpg"
        }
    };

    const params = new URLSearchParams(window.location.search);
    const collection = params.get('collection');
    const levelA = params.get('levelA');

    if (collection === 'wedding' || levelA) {
        SiteGallery.renderEmbedPage({
            page: "video.html?collection=wedding",
            title: "Wedding",
            embedType: "video",
            parentCrumb: { label: "Video", href: "video.html" },
            data: WEDDING_DATA
        });
        // Normalize links inside Wedding grid so levelA works cleanly
        document.querySelectorAll('.card-grid a.card-item').forEach((a) => {
            const href = a.getAttribute('href') || '';
            if (href.includes('?collection=wedding?')) {
                a.setAttribute('href', href.replace('?collection=wedding?', '?collection=wedding&'));
            }
        });
        return;
    }

    async function renderVideoRoot() {
        const parentSection = document.getElementById('parent');
        const leafSection = document.getElementById('generic-container');
        if (leafSection) leafSection.classList.add('hide');

        const headerEl = parentSection.querySelector('.generic-header');
        const container = parentSection.querySelector('.generic-leaf-container');
        if (headerEl) headerEl.innerHTML = `<a href="video.html">Video</a>`;

        let familyCover = "img/videoSpillianShort.jpg";
        let familyCount = 123;
        try {
            const res = await fetch("data/family-videos/index.json");
            if (res.ok) {
                const groups = await res.json();
                if (groups.length && groups[0].cover) familyCover = groups[0].cover;
                familyCount = groups.reduce((sum, g) => sum + (g.count || 0), 0);
            }
        } catch (_) {
            // Fall back to default cover/count
        }

        const collections = [
            {
                name: "Family Videos",
                href: "family-videos.html",
                cover: familyCover,
                count: familyCount
            },
            {
                name: "Wedding",
                href: "video.html?collection=wedding",
                cover: "img/videoSpillianShort.jpg",
                count: Object.keys(WEDDING_DATA).length
            }
        ];

        const grid = document.createElement('div');
        grid.className = 'card-grid';
        grid.innerHTML = collections.map((c) => `
            <a href="${c.href}" class="card-item">
                <div class="card-media">
                    <img src="${c.cover}" alt="${c.name}" loading="eager" decoding="async">
                </div>
                <div class="card-label">
                    <span>${c.name}</span><small class="card-count">${c.count}</small>
                </div>
            </a>
        `).join('');

        container.appendChild(grid);
        grid.querySelectorAll('img').forEach((img) => {
            if (img.complete && img.naturalWidth > 0) img.classList.add('is-loaded');
            else img.addEventListener('load', () => img.classList.add('is-loaded'), { once: true });
        });
    }

    renderVideoRoot();
})();
