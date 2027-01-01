(function () {
    'use strict';

    const NAV_ITEMS = [
        { label: 'Travel', path: 'travel.html' },
        { label: 'Video', path: 'video.html' },
        { label: 'Food', path: 'food.html' },
        { label: 'Startups', path: 'startups.html' },
        { label: 'Blog', path: 'blog.html' },
        { label: 'Ancestry', path: 'ancestry.html' },
        { label: 'Carpentry', path: 'carpentry.html' }
    ];

    const SOCIAL_ROW_1 = [
        { href: 'https://www.instagram.com/kanharm', icon: 'fab fa-instagram', label: 'Instagram' },
        { href: 'https://www.facebook.com/kanhar', icon: 'fab fa-facebook', label: 'Facebook' },
        { href: 'https://twitter.com/kanhar', icon: 'fab fa-twitter', label: 'Twitter' },
        { href: 'https://github.com/kanhar', icon: 'fab fa-github', label: 'GitHub' },
        { href: 'https://www.linkedin.com/in/kanhar/', icon: 'fab fa-linkedin', label: 'LinkedIn' }
    ];

    const SOCIAL_ROW_2 = [
        { href: 'https://www.alltrails.com/members/kanhar-munshi', icon: 'fas fa-hiking', label: 'AllTrails' },
        { href: 'https://en.divelogs.de/log/kanhar', img: 'font/scubaIcon.png', label: 'Divelogs' },
        { href: 'https://www.codeproject.com/Members/kanhar22', icon: 'fas fa-code-branch', label: 'CodeProject' },
        { href: 'https://www.athlinks.com/athletes/297194762', icon: 'fas fa-running', label: 'Athlinks' },
        { href: 'https://dotnetfiddle.net/Authors/197516/Kanhar', icon: 'fab fa-jsfiddle', label: '.NET Fiddle' }
    ];

    function getRootPrefix() {
        const header = document.getElementById('main-header');
        const configured = header && header.dataset.root;
        if (configured !== undefined) return configured;
        const path = window.location.pathname;
        return path.includes('/blog/') ? '../' : '';
    }

    function isNavActive(itemPath) {
        const path = window.location.pathname.toLowerCase();
        if (itemPath === 'blog.html' && path.includes('/blog/')) return true;
        if (itemPath === 'video.html' && (path.endsWith('/video.html') || path.endsWith('/family-videos.html'))) return true;
        return path.endsWith('/' + itemPath.toLowerCase()) || path === itemPath.toLowerCase();
    }

    function renderSocialRow(items, root) {
        return `<div class="social-icons">${items
            .map((item) => {
                const inner = item.img
                    ? `<img src="${root}${item.img}" alt="${item.label}" class="social-custom-icon" width="18" height="18">`
                    : `<i class="${item.icon}" aria-hidden="true"></i>`;
                return `<a href="${item.href}" target="_blank" rel="noopener noreferrer" aria-label="${item.label}" title="${item.label}">${inner}</a>`;
            })
            .join('')}</div>`;
    }

    function initNavigation() {
        const header = document.getElementById('main-header');
        if (!header) return;

        const root = getRootPrefix();
        const navLinks = NAV_ITEMS.map((item) => {
            const activeClass = isNavActive(item.path) ? ' class="active" aria-current="page"' : '';
            return `<li><a href="${root}${item.path}"${activeClass}>${item.label}</a></li>`;
        }).join('');

        header.innerHTML = `
            <div class="sidebar-inner">
                <div class="brand-block">
                    <a href="${root}index.html" class="logo-text">kanhar<br>munshi</a>
                    <span class="tagline">photography and film</span>
                </div>
                <nav aria-label="Primary navigation">
                    <ul class="nav-list">${navLinks}</ul>
                </nav>
                <div class="sidebar-footer">
                    ${renderSocialRow(SOCIAL_ROW_1, root)}
                    ${renderSocialRow(SOCIAL_ROW_2, root)}
                    <p class="copyright">&copy; Kanhar Munshi. All rights reserved.</p>
                </div>
            </div>
        `;

        // Ensure backdrop exists for mobile drawer
        let backdrop = document.getElementById('nav-backdrop');
        if (!backdrop) {
            backdrop = document.createElement('div');
            backdrop.id = 'nav-backdrop';
            backdrop.setAttribute('aria-hidden', 'true');
            document.body.appendChild(backdrop);
        }

        const navBtn = document.getElementById('nav-btn');
        if (!navBtn) return;

        navBtn.setAttribute('role', 'button');
        navBtn.setAttribute('tabindex', '0');
        navBtn.setAttribute('aria-label', 'Toggle navigation menu');
        navBtn.setAttribute('aria-expanded', 'false');

        function setMenuOpen(open) {
            header.classList.toggle('show', open);
            backdrop.classList.toggle('show', open);
            navBtn.setAttribute('aria-expanded', String(open));
            const icon = navBtn.querySelector('i');
            if (icon) {
                icon.className = open ? 'fas fa-times' : 'fas fa-bars';
            }
        }

        navBtn.addEventListener('click', () => {
            setMenuOpen(!header.classList.contains('show'));
        });

        navBtn.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setMenuOpen(!header.classList.contains('show'));
            }
        });

        backdrop.addEventListener('click', () => setMenuOpen(false));

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && header.classList.contains('show')) {
                setMenuOpen(false);
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initNavigation);
    } else {
        initNavigation();
    }
})();
