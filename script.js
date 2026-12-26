document.documentElement.classList.add('js');

const orbCanvas = document.querySelector('.neural-orb');
const heroVisual = document.querySelector('.hero-visual');
if (orbCanvas && heroVisual) {
    const context = orbCanvas.getContext('2d');
    if (context) {
        const pointCount = 132;
        const points = Array.from({ length: pointCount }, (_, index) => {
            const y = 1 - (index / (pointCount - 1)) * 2;
            const radius = Math.sqrt(1 - y * y);
            const angle = Math.PI * (3 - Math.sqrt(5)) * index;
            return { x: Math.cos(angle) * radius, y, z: Math.sin(angle) * radius };
        });
        const edges = [];
        points.forEach((point, index) => {
            for (let otherIndex = index + 1; otherIndex < points.length; otherIndex += 1) {
                const other = points[otherIndex];
                const distance = (point.x - other.x) ** 2 + (point.y - other.y) ** 2 + (point.z - other.z) ** 2;
                if (distance < 0.105) edges.push([index, otherIndex]);
            }
        });
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
        const projected = new Array(pointCount);
        let width = 0;
        let height = 0;
        let pointerX = 0;
        let pointerY = 0;
        let visible = false;
        let frame = 0;

        function resizeOrb() {
            const bounds = heroVisual.getBoundingClientRect();
            const pixelRatio = Math.min(window.devicePixelRatio || 1, window.innerWidth < 700 ? 1.25 : 1.5);
            width = bounds.width;
            height = bounds.height;
            orbCanvas.width = Math.round(width * pixelRatio);
            orbCanvas.height = Math.round(height * pixelRatio);
            context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
            if (reducedMotion.matches) drawOrb(performance.now());
        }

        function drawOrb(time) {
            context.clearRect(0, 0, width, height);
            if (!width || !height) return;

            const rotationY = time * 0.00012 + pointerX * 0.25;
            const rotationX = time * 0.000075 + pointerY * 0.18;
            const scale = Math.min(width, height) * 0.39;
            const centerX = width * 0.54;
            const centerY = height * 0.47;
            const sinY = Math.sin(rotationY);
            const cosY = Math.cos(rotationY);
            const sinX = Math.sin(rotationX);
            const cosX = Math.cos(rotationX);

            points.forEach((point, index) => {
                const x = point.x * cosY - point.z * sinY;
                const z = point.x * sinY + point.z * cosY;
                const y = point.y * cosX - z * sinX;
                const depth = point.y * sinX + z * cosX;
                const perspective = 2.7 / (3.15 - depth);
                projected[index] = {
                    x: centerX + x * perspective * scale,
                    y: centerY + y * perspective * scale,
                    depth
                };
            });

            edges.forEach(([start, end]) => {
                const first = projected[start];
                const second = projected[end];
                const depth = (first.depth + second.depth) / 2;
                context.beginPath();
                context.moveTo(first.x, first.y);
                context.lineTo(second.x, second.y);
                context.strokeStyle = `rgba(119, 160, 255, ${0.035 + (depth + 1) * 0.065})`;
                context.lineWidth = depth > 0 ? 0.8 : 0.55;
                context.stroke();
            });

            projected.forEach((point) => {
                const depthAlpha = 0.32 + (point.depth + 1) * 0.32;
                const radius = point.depth > 0 ? 1.7 : 1.1;
                context.beginPath();
                context.arc(point.x, point.y, radius, 0, Math.PI * 2);
                context.fillStyle = `rgba(${point.depth > 0 ? '160, 188, 255' : '125, 147, 220'}, ${depthAlpha})`;
                context.fill();
            });
        }

        function animateOrb(time) {
            if (!visible || reducedMotion.matches) {
                frame = 0;
                return;
            }
            drawOrb(time);
            frame = window.requestAnimationFrame(animateOrb);
        }

        function updateAnimation() {
            if (frame) window.cancelAnimationFrame(frame);
            frame = 0;
            if (visible && !reducedMotion.matches) frame = window.requestAnimationFrame(animateOrb);
            else drawOrb(performance.now());
        }

        heroVisual.addEventListener('pointermove', (event) => {
            const bounds = heroVisual.getBoundingClientRect();
            pointerX = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2;
            pointerY = ((event.clientY - bounds.top) / bounds.height - 0.5) * 2;
            if (reducedMotion.matches) drawOrb(performance.now());
        });
        heroVisual.addEventListener('pointerleave', () => {
            pointerX = 0;
            pointerY = 0;
            if (reducedMotion.matches) drawOrb(performance.now());
        });

        if ('ResizeObserver' in window) new ResizeObserver(resizeOrb).observe(heroVisual);
        else window.addEventListener('resize', resizeOrb);
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(([entry]) => {
                visible = entry.isIntersecting;
                updateAnimation();
            }).observe(heroVisual);
        } else {
            visible = true;
        }
        reducedMotion.addEventListener('change', updateAnimation);
        resizeOrb();
        updateAnimation();
        orbCanvas.dataset.ready = 'true';
    }
}

const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#primary-navigation');

function closeNavigation() {
    if (!menuButton || !navigation) return;
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Open navigation menu');
    navigation.classList.remove('is-open');
}

if (menuButton && navigation) {
    menuButton.addEventListener('click', () => {
        const isOpen = menuButton.getAttribute('aria-expanded') === 'true';
        menuButton.setAttribute('aria-expanded', String(!isOpen));
        menuButton.setAttribute('aria-label', isOpen ? 'Open navigation menu' : 'Close navigation menu');
        navigation.classList.toggle('is-open', !isOpen);
    });

    navigation.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', closeNavigation);
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            closeNavigation();
            menuButton.focus();
        }
    });

    window.addEventListener('resize', () => {
        if (window.matchMedia('(min-width: 701px)').matches) closeNavigation();
    });
}

const year = document.querySelector('#current-year');
if (year) year.textContent = String(new Date().getFullYear());

const revealItems = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.12 });

    revealItems.forEach((item) => revealObserver.observe(item));
} else {
    revealItems.forEach((item) => item.classList.add('is-visible'));
}

const sections = document.querySelectorAll('main section[id]');
const sectionLinks = document.querySelectorAll('.nav-links a[href^="#"]');
if ('IntersectionObserver' in window && sections.length) {
    const sectionObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            sectionLinks.forEach((link) => {
                if (link.getAttribute('href') === `#${entry.target.id}`) {
                    link.setAttribute('aria-current', 'location');
                } else {
                    link.removeAttribute('aria-current');
                }
            });
        });
    }, { rootMargin: '-30% 0px -60% 0px' });

    sections.forEach((section) => sectionObserver.observe(section));
}

if (window.matchMedia('(hover: hover) and (pointer: fine)').matches
    && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.querySelectorAll('.project-card, .skill-card').forEach((card) => {
        card.addEventListener('pointermove', (event) => {
            const bounds = card.getBoundingClientRect();
            const x = (event.clientX - bounds.left) / bounds.width;
            const y = (event.clientY - bounds.top) / bounds.height;
            card.style.setProperty('--tilt-x', `${(0.5 - y) * 4}deg`);
            card.style.setProperty('--tilt-y', `${(x - 0.5) * 5}deg`);
        });
        card.addEventListener('pointerleave', () => {
            card.style.removeProperty('--tilt-x');
            card.style.removeProperty('--tilt-y');
        });
    });
}
