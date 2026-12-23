// Landing page slideshow: photos slide in from the right. Uses photos added in the
// admin dashboard; shows the built-in school photos if there are none (or the server is asleep).
(function () {
    var hero = document.querySelector('.hero-banner .hero-image');
    if (!hero) return;

    var DEFAULTS = [
        { src: 'images/hero/hero1.jpg', alt: "St. Paul's Akoko main gate" },
        { src: 'images/hero/hero2.jpg', alt: 'Administration block' },
        { src: 'images/hero/hero3.jpg', alt: 'Classrooms' },
        { src: 'images/hero/hero4.jpg', alt: 'Computer lab' },
        { src: 'images/hero/hero5.jpg', alt: 'Library' },
        { src: 'images/hero/hero6.jpg', alt: 'Library book shelves' },
        { src: 'images/hero/hero7.jpg', alt: 'School gate and security office' }
    ];
    var INTERVAL = 5000, SPEED = 800;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var speed = reduce ? 0 : SPEED;

    var box = document.createElement('div'); box.className = 'hero-slides';
    var prev = document.createElement('button'); prev.className = 'hero-btn hero-prev'; prev.type = 'button';
    prev.setAttribute('aria-label', 'Previous photo'); prev.innerHTML = '&#8249;';
    var next = document.createElement('button'); next.className = 'hero-btn hero-next'; next.type = 'button';
    next.setAttribute('aria-label', 'Next photo'); next.innerHTML = '&#8250;';
    var dotsBox = document.createElement('div'); dotsBox.className = 'hero-dots';
    hero.insertBefore(box, hero.firstChild);
    hero.appendChild(prev); hero.appendChild(next); hero.appendChild(dotsBox);

    var slides = [], dots = [], cur = 0, busy = false, timer = null, paused = false;

    function build(list) {
        box.innerHTML = ''; dotsBox.innerHTML = ''; slides = []; dots = []; cur = 0; busy = false;
        list.forEach(function (p, i) {
            var s = document.createElement('div'); s.className = 'hero-slide';
            var img = document.createElement('img'); img.src = p.src; img.alt = p.alt || '';
            img.decoding = 'async'; if (i > 0) img.loading = 'lazy';
            s.appendChild(img);
            s.style.transform = i === 0 ? 'translateX(0)' : 'translateX(100%)';
            s.style.visibility = i === 0 ? 'visible' : 'hidden';
            box.appendChild(s); slides.push(s);
            var d = document.createElement('button'); d.type = 'button'; d.className = 'hero-dot' + (i === 0 ? ' active' : '');
            d.setAttribute('aria-label', 'Show photo ' + (i + 1));
            d.addEventListener('click', function () { go(i, i > cur ? 1 : -1); restart(); });
            dotsBox.appendChild(d); dots.push(d);
        });
        var single = list.length < 2;
        prev.style.display = next.style.display = dotsBox.style.display = single ? 'none' : '';
        restart();
    }

    function go(n, dir) {
        if (busy || slides.length < 2) return;
        n = (n + slides.length) % slides.length;
        if (n === cur) return;
        dir = dir || 1; busy = true;
        var out = slides[cur], inn = slides[n];
        var pre = new Image(); pre.src = slides[(n + 1) % slides.length].firstChild.src;
        inn.style.transition = 'none'; inn.style.visibility = 'visible';
        inn.style.transform = 'translateX(' + (dir * 100) + '%)';
        void inn.offsetWidth;
        var t = 'transform ' + speed + 'ms ease';
        inn.style.transition = t; out.style.transition = t;
        inn.style.transform = 'translateX(0)';
        out.style.transform = 'translateX(' + (-dir * 100) + '%)';
        dots[cur].classList.remove('active'); dots[n].classList.add('active');
        var old = cur; cur = n;
        setTimeout(function () { out.style.visibility = 'hidden'; busy = false; }, speed + 30);
    }

    function restart() {
        clearInterval(timer);
        if (slides.length < 2) return;
        timer = setInterval(function () { if (!paused && !document.hidden) go(cur + 1, 1); }, INTERVAL);
    }

    prev.addEventListener('click', function () { go(cur - 1, -1); restart(); });
    next.addEventListener('click', function () { go(cur + 1, 1); restart(); });
    hero.addEventListener('mouseenter', function () { paused = true; });
    hero.addEventListener('mouseleave', function () { paused = false; });
    var x0 = null;
    hero.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    hero.addEventListener('touchend', function (e) {
        if (x0 === null) return;
        var dx = e.changedTouches[0].clientX - x0; x0 = null;
        if (Math.abs(dx) > 50) { go(cur + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1); restart(); }
    });

    build(DEFAULTS);

    // Replace with the photos added by the school, if any
    fetch('/admin/gallery').then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        if (d && d.success && d.photos && d.photos.length) {
            build(d.photos.map(function (p) {
                return { src: '/admin/gallery/' + p.id + '/image', alt: p.caption || "St. Paul's Akoko Senior School" };
            }));
        }
    }).catch(function () { /* keep the built-in photos */ });
})();
