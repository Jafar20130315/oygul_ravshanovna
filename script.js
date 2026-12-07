(function () {
        'use strict';

        /* ==========================================================
           Конфигурация
           ========================================================== */
        var WORKER_URL = 'https://oygulravshanovna.windowsnoutbook.workers.dev';
        var MOTION_OK  = !document.documentElement.classList.contains('no-motion');
        var FINE       = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;

        function $(s, c) { return (c || document).querySelector(s); }
        function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
        function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
        function lerp(a, b, t) { return a + (b - a) * t; }

        /* ==========================================================
           Старт: ждём шрифты, но не дольше 1.5 с
           ========================================================== */
        var fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
        Promise.race([fontsReady, new Promise(function (r) { setTimeout(r, 1500); })])
            .then(function () { requestAnimationFrame(function () { document.body.classList.add('is-loaded'); }); });

        /* ==========================================================
           Reveal по скроллу
           ========================================================== */
        var revealEls = $$('[data-reveal]');
        if ('IntersectionObserver' in window) {
            var io = new IntersectionObserver(function (entries) {
                entries.forEach(function (e) {
                    if (!e.isIntersecting) return;
                    e.target.classList.add('is-inview');
                    io.unobserve(e.target);
                    e.target.addEventListener('transitionend', function () { e.target.style.willChange = 'auto'; }, { once: true });
                });
            }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
            revealEls.forEach(function (el) { io.observe(el); });
        } else {
            revealEls.forEach(function (el) { el.classList.add('is-inview'); });
        }

        /* ==========================================================
           Шапка
           ========================================================== */
        var header = $('#site-header'), lastY = window.pageYOffset;
        window.addEventListener('scroll', function () {
            var y = window.pageYOffset;
            header.classList.toggle('is-scrolled', y > 20);
            if (!document.documentElement.classList.contains('menu-open')) {
                if (y > 120 && y > lastY + 6) header.classList.add('is-hidden');
                else if (y < lastY - 6 || y < 120) header.classList.remove('is-hidden');
            }
            lastY = y;
        }, { passive: true });

        /* ==========================================================
           Мобильное меню
           ========================================================== */
        var menuBtn = $('#menu-toggle'), menu = $('#menu');
        function setMenu(open) {
            document.documentElement.classList.toggle('menu-open', open);
            menu.classList.toggle('is-open', open);
            menuBtn.setAttribute('aria-expanded', String(open));
            if (open) { header.classList.remove('is-hidden'); $('a', menu).focus({ preventScroll: true }); }
        }
        menuBtn.addEventListener('click', function () { setMenu(!menu.classList.contains('is-open')); });
        window.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
        window.addEventListener('resize', function () { if (window.innerWidth >= 980) setMenu(false); });

        /* ==========================================================
           Плавный скролл к якорям
           ========================================================== */
        var scrollRaf = null;
        function easeInOut(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
        function glideTo(el) {
            var start = window.pageYOffset;
            var end = el.getBoundingClientRect().top + start - 68 - 14;
            var dist = end - start;
            if (!MOTION_OK || Math.abs(dist) < 2) { window.scrollTo(0, end); return; }
            var dur = clamp(Math.abs(dist) * .5, 500, 1100), t0 = performance.now();
            cancelAnimationFrame(scrollRaf);
            function step(now) {
                var p = clamp((now - t0) / dur, 0, 1);
                window.scrollTo(0, start + dist * easeInOut(p));
                if (p < 1) scrollRaf = requestAnimationFrame(step);
            }
            scrollRaf = requestAnimationFrame(step);
        }
        $$('a[href^="#"]').forEach(function (a) {
            a.addEventListener('click', function (e) {
                var hash = a.getAttribute('href');
                if (!hash || hash.length < 2) return;
                var el = document.querySelector(hash);
                if (!el) return;
                e.preventDefault();
                if (menu.classList.contains('is-open')) setMenu(false);
                glideTo(el);
                if (history.replaceState) history.replaceState(null, '', hash);
            });
        });

        /* ==========================================================
           Pointer-эффекты: наклон фото, магнит кнопок, свет на карточках
           ========================================================== */
        var photoWrap = $('.hero-photo'), photo = $('.photo');
        var tilt = { x: 0, y: 0, tx: 0, ty: 0 };
        if (FINE && photoWrap) {
            photoWrap.addEventListener('pointermove', function (e) {
                var r = photoWrap.getBoundingClientRect();
                tilt.ty = ((e.clientX - r.left) / r.width - .5) * 4;
                tilt.tx = -((e.clientY - r.top) / r.height - .5) * 4;
            });
            photoWrap.addEventListener('pointerleave', function () { tilt.tx = 0; tilt.ty = 0; });
        }

        var mags = FINE ? $$('.btn').map(function (el) { return { el: el, x: 0, y: 0, tx: 0, ty: 0 }; }) : [];
        mags.forEach(function (m) {
            m.el.addEventListener('pointermove', function (e) {
                var r = m.el.getBoundingClientRect();
                m.tx = clamp((e.clientX - (r.left + r.width / 2)) * .1, -4, 4);
                m.ty = clamp((e.clientY - (r.top + r.height / 2)) * .14, -3, 3);
            });
            m.el.addEventListener('pointerleave', function () { m.tx = 0; m.ty = 0; });
        });

        if (FINE) $$('.card, .module, .service, .diff-card').forEach(function (el) {
            el.addEventListener('pointermove', function (e) {
                var r = el.getBoundingClientRect();
                el.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100) + '%');
                el.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100) + '%');
            });
        });

        /* ==========================================================
           Единый rAF-движок: параллакс + наклон + магнит
           ========================================================== */
        var pEls = $$('[data-parallax]'), geo = [], smoothY = window.pageYOffset, raf = null, running = false;
        function measure() {
            geo = pEls.map(function (el) {
                var r = el.getBoundingClientRect();
                return { el: el, speed: parseFloat(el.getAttribute('data-parallax')) || .05, top: r.top + window.pageYOffset, h: r.height };
            });
        }
        measure();
        window.addEventListener('resize', measure);
        window.addEventListener('load', measure);
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);

        function frame() {
            smoothY = lerp(smoothY, window.pageYOffset, .12);
            geo.forEach(function (p) {
                var d = clamp((smoothY + window.innerHeight / 2 - (p.top + p.h / 2)) * p.speed, -22, 22);
                p.el.style.transform = 'translate3d(0,' + d.toFixed(1) + 'px,0)';
            });
            if (photo) {
                tilt.x = lerp(tilt.x, tilt.tx, .1);
                tilt.y = lerp(tilt.y, tilt.ty, .1);
                photo.style.setProperty('--tilt-x', tilt.x.toFixed(2) + 'deg');
                photo.style.setProperty('--tilt-y', tilt.y.toFixed(2) + 'deg');
            }
            mags.forEach(function (m) {
                m.x = lerp(m.x, m.tx, .16);
                m.y = lerp(m.y, m.ty, .16);
                m.el.style.setProperty('--mag-x', m.x.toFixed(2) + 'px');
                m.el.style.setProperty('--mag-y', m.y.toFixed(2) + 'px');
            });
            raf = requestAnimationFrame(frame);
        }
        function startEngine() { if (!running && MOTION_OK) { running = true; raf = requestAnimationFrame(frame); } }
        function stopEngine() { running = false; cancelAnimationFrame(raf); }
        document.addEventListener('visibilitychange', function () { document.hidden ? stopEngine() : startEngine(); });
        startEngine();

        /* ==========================================================
           Выбор услуги → select + скролл + подсветка
           ========================================================== */
        var select = $('#service-select'), formCard = $('#form-card'), nameInput = $('#f-name');
        $$('[data-service]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                select.value = btn.getAttribute('data-service');
                glideTo($('#contact'));
                formCard.classList.add('is-highlighted');
                setTimeout(function () { formCard.classList.remove('is-highlighted'); }, 1500);
                setTimeout(function () { nameInput.focus({ preventScroll: true }); }, MOTION_OK ? 650 : 100);
            });
        });

        /* ==========================================================
           Форма → Worker → Telegram.
           Поля берём по id: form.name перекрывается свойством формы.
           Таймаут — вручную: AbortSignal.timeout нет в старых WebView.
           Content-Type text/plain — простой запрос, без CORS-preflight.
           ========================================================== */
        var form = $('#lead-form');
        var phoneInput = $('#f-phone'), messageInput = $('#f-message');
        var honeypot = form.elements.namedItem('website');
        var submitBtn = $('#submit-btn'), btnText = $('.btn-text', submitBtn);
        var successBox = $('#form-success'), alertBox = $('#form-alert');

        form.addEventListener('submit', function (e) {
            e.preventDefault();
            alertBox.classList.remove('is-visible');
            if (!form.reportValidity()) return;
            if (submitBtn.disabled) return;

            submitBtn.disabled = true;
            submitBtn.classList.add('is-loading');
            btnText.textContent = 'Юборилмоқда...';

            var payload = JSON.stringify({
                name: nameInput.value.trim(),
                phone: phoneInput.value.trim(),
                service: select.value,
                message: messageInput.value.trim(),
                website: honeypot ? honeypot.value : ''
            });

            var controller = new AbortController();
            var timer = setTimeout(function () { controller.abort(); }, 20000);

            fetch(WORKER_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
                body: payload,
                signal: controller.signal,
                cache: 'no-store'
            })
                .then(function (res) {
                    return res.text().then(function (raw) {
                        var data = null;
                        try { data = JSON.parse(raw); } catch (err) {}
                        if (!res.ok || !data || data.ok !== true) {
                            console.error('Worker javobi:', res.status, raw);
                            throw new Error('bad response');
                        }
                        form.hidden = true;
                        successBox.hidden = false;
                        requestAnimationFrame(function () { successBox.classList.add('is-shown'); });
                        successBox.focus({ preventScroll: true });
                    });
                })
                .catch(function (err) {
                    console.error('Yuborish xatosi:', err);
                    alertBox.classList.add('is-visible');
                })
                .then(function () {
                    clearTimeout(timer);
                    submitBtn.disabled = false;
                    submitBtn.classList.remove('is-loading');
                    btnText.textContent = 'Ариза қолдириш';
                });
        });

        $('#form-reset').addEventListener('click', function () {
            form.reset();
            successBox.classList.remove('is-shown');
            successBox.hidden = true;
            form.hidden = false;
            nameInput.focus();
        });
    })();