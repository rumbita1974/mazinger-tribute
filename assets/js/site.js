/* Generación Mazinger — shared site script (no dependencies) */
(function () {
  'use strict';

  // ---------- language ----------
  var html = document.documentElement;
  function getLang() { return html.getAttribute('data-lang') === 'es' ? 'es' : 'en'; }
  function setLang(lang) {
    html.setAttribute('data-lang', lang);
    html.lang = lang;
    try { localStorage.setItem('gm-lang', lang); } catch (e) {}
    applyPlaceholders();
    document.dispatchEvent(new CustomEvent('langchange', { detail: lang }));
  }
  // inputs carry data-ph-en / data-ph-es placeholders
  function applyPlaceholders() {
    var l = getLang();
    document.querySelectorAll('[data-ph-en]').forEach(function (el) {
      el.placeholder = el.getAttribute('data-ph-' + l) || el.getAttribute('data-ph-en');
    });
    document.querySelectorAll('[data-title-en]').forEach(function (el) {
      el.title = el.getAttribute('data-title-' + l) || el.getAttribute('data-title-en');
    });
  }
  window.GM = { getLang: getLang, setLang: setLang, t: function (en, es) { return getLang() === 'es' ? es : en; } };

  // ---------- header & footer (shared on every page) ----------
  var page = (location.pathname.split('/').pop() || 'index').replace('.html', '') || 'index';
  var links = [
    ['/', 'index', 'Home', 'Inicio'],
    ['/go-nagai', 'go-nagai', 'Go Nagai', 'Go Nagai'],
    ['/mazinger', 'mazinger', 'Mazinger Z & Great', 'Mazinger Z y Gran'],
    ['/robots', 'robots', 'Robot Hangar', 'Hangar de Robots'],
    ['/collection', 'collection', 'My Collection', 'Mi Colección'],
    ['/guestbook', 'guestbook', 'Guestbook', 'Libro de Visitas']
  ];
  var header = document.getElementById('site-header');
  if (header) {
    header.className = 'site-header';
    header.innerHTML =
      '<nav class="nav">' +
      '<a class="brand" href="/"><span class="brand-badge">Z</span><span>' +
      '<span lang="en">MAZINGER GENERATION</span><span lang="es">GENERACIÓN MAZINGER</span>' +
      '<small><span lang="en">A GEN-X SUPER ROBOT TRIBUTE</span><span lang="es">TRIBUTO A LOS SUPER ROBOTS</span></small></span></a>' +
      '<button class="menu-btn" aria-label="Menu">☰</button>' +
      '<div class="nav-links">' +
      links.map(function (l) {
        return '<a href="' + l[0] + '"' + (l[1] === page ? ' class="active"' : '') + '><span lang="en">' + l[2] + '</span><span lang="es">' + l[3] + '</span></a>';
      }).join('') +
      '<button class="lang-toggle" type="button"><span lang="en">ES · ESPAÑOL</span><span lang="es">EN · ENGLISH</span></button>' +
      '</div></nav>';
    header.querySelector('.menu-btn').addEventListener('click', function () {
      header.querySelector('.nav-links').classList.toggle('open');
    });
    header.querySelector('.lang-toggle').addEventListener('click', function () {
      setLang(getLang() === 'es' ? 'en' : 'es');
    });
  }
  var footer = document.getElementById('site-footer');
  if (footer) {
    footer.className = 'site-footer';
    footer.innerHTML =
      '<div class="wrap"><div>' +
      '<p><strong style="font-family:var(--display);color:#fff">' +
      '<span lang="en">MAZINGER GENERATION</span><span lang="es">GENERACIÓN MAZINGER</span></strong></p>' +
      '<p><span lang="en">A non-commercial fan tribute made with love for everyone who grew up with giant robots, from Caracas to Madrid, Lima, Santiago, Rome and beyond. ' +
      'All characters, names and series belong to their respective owners (Go Nagai / Dynamic Planning, Toei Animation, Leiji Matsumoto, Eiken and others). ' +
      'This site is not affiliated with any of them. Photos: the author\'s private collection.</span>' +
      '<span lang="es">Un tributo de fans sin fines de lucro, hecho con cariño para todos los que crecimos con robots gigantes, de Caracas a Madrid, Lima, Santiago, Roma y más allá. ' +
      'Todos los personajes, nombres y series pertenecen a sus respectivos dueños (Go Nagai / Dynamic Planning, Toei Animation, Leiji Matsumoto, Eiken y otros). ' +
      'Este sitio no está afiliado a ninguno de ellos. Fotos: colección privada del autor.</span></p></div>' +
      '<div><p><span lang="en">Explore</span><span lang="es">Explora</span></p><p>' +
      links.map(function (l) { return '<a href="' + l[0] + '"><span lang="en">' + l[2] + '</span><span lang="es">' + l[3] + '</span></a>'; }).join(' · ') +
      '</p><p class="kana">スーパーロボット大好き</p></div></div>' +
      '<div class="credit-banner"><div class="wrap">' +
      '<span class="cb-flag" title="Venezuela">🇻🇪</span>' +
      '<div class="cb-text">' +
      '<span class="cb-label"><span lang="en">Designed &amp; developed by</span><span lang="es">Diseñado y desarrollado por</span></span>' +
      '<span class="cb-name chrome gold">A. GUILLEN</span>' +
      '<span class="cb-copy">© ' + new Date().getFullYear() + ' <span lang="en">Mazinger Generation · Site design, texts &amp; photos. All rights reserved.</span>' +
      '<span lang="es">Generación Mazinger · Diseño, textos y fotos del sitio. Todos los derechos reservados.</span></span>' +
      '</div>' +
      '<span class="cb-flag" title="España">🇪🇸</span>' +
      '</div></div>';
  }

  // ---------- background layers ----------
  ['stars', 'scanlines'].forEach(function (c) {
    if (!document.querySelector('.' + c)) {
      var d = document.createElement('div'); d.className = c; d.setAttribute('aria-hidden', 'true');
      document.body.appendChild(d);
    }
  });

  // ---------- reveal on scroll ----------
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); countUp(e.target); }
    });
  }, { threshold: 0.12 }) : null;
  document.querySelectorAll('.reveal').forEach(function (el) { io ? io.observe(el) : el.classList.add('in'); });

  // ---------- animated counters: <span class="stat" data-count="92"> ----------
  function countUp(root) {
    root.querySelectorAll('[data-count]').forEach(function (el) {
      if (el.dataset.done) return; el.dataset.done = 1;
      var target = +el.dataset.count, start = performance.now(), dur = 1400;
      (function step(now) {
        var p = Math.min(1, (now - start) / dur);
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      })(start);
    });
  }

  // ---------- 3D tilt on cards ----------
  if (matchMedia('(hover: hover)').matches) {
    document.querySelectorAll('.tilt').forEach(function (card) {
      card.addEventListener('mousemove', function (e) {
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = 'perspective(900px) rotateY(' + x * 10 + 'deg) rotateX(' + -y * 10 + 'deg) translateY(-4px)';
      });
      card.addEventListener('mouseleave', function () { card.style.transform = ''; });
    });
  }

  // ---------- hero parallax: elements with data-depth ----------
  var par = document.querySelectorAll('[data-depth]');
  if (par.length && matchMedia('(hover: hover)').matches) {
    window.addEventListener('mousemove', function (e) {
      var x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
      par.forEach(function (el) {
        var d = +el.dataset.depth;
        el.style.transform = 'translate(' + (-x * d) + 'px,' + (-y * d) + 'px)';
      });
    });
  }

  // ---------- lightbox for any [data-lightbox] group ----------
  var groups = {};
  document.querySelectorAll('[data-lightbox]').forEach(function (fig) {
    var g = fig.dataset.lightbox; (groups[g] = groups[g] || []).push(fig);
    fig.addEventListener('click', function () { openBox(g, groups[g].indexOf(fig)); });
  });
  var box, idx = 0, cur = [];
  function openBox(g, i) {
    cur = groups[g].filter(function (f) { return f.offsetParent !== null; }); idx = Math.max(0, cur.indexOf(groups[g][i]));
    if (!box) {
      box = document.createElement('div'); box.className = 'lightbox';
      box.innerHTML = '<button class="close" aria-label="Close">✕</button><button class="prev" aria-label="Previous">‹</button><img alt=""><p></p><button class="next" aria-label="Next">›</button>';
      document.body.appendChild(box);
      box.addEventListener('click', function (e) { if (e.target === box) box.classList.remove('open'); });
      box.querySelector('.close').onclick = function () { box.classList.remove('open'); };
      box.querySelector('.prev').onclick = function () { show(idx - 1); };
      box.querySelector('.next').onclick = function () { show(idx + 1); };
      document.addEventListener('keydown', function (e) {
        if (!box.classList.contains('open')) return;
        if (e.key === 'Escape') box.classList.remove('open');
        if (e.key === 'ArrowLeft') show(idx - 1);
        if (e.key === 'ArrowRight') show(idx + 1);
      });
    }
    show(idx); box.classList.add('open');
  }
  function show(i) {
    idx = (i + cur.length) % cur.length;
    var fig = cur[idx], img = fig.querySelector('img');
    box.querySelector('img').src = fig.dataset.full || img.src;
    var cap = fig.querySelector('figcaption');
    box.querySelector('p').innerHTML = cap ? cap.innerHTML : '';
  }

  applyPlaceholders();
})();
