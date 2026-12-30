/* Guestbook: reads and writes /api/guestbook */
(function () {
  'use strict';
  var COUNTRIES = [
    ['Venezuela', '🇻🇪'], ['España', '🇪🇸'], ['México', '🇲🇽'], ['Colombia', '🇨🇴'], ['Argentina', '🇦🇷'], ['Chile', '🇨🇱'],
    ['Perú', '🇵🇪'], ['Ecuador', '🇪🇨'], ['Bolivia', '🇧🇴'], ['Paraguay', '🇵🇾'], ['Uruguay', '🇺🇾'], ['Panamá', '🇵🇦'],
    ['Costa Rica', '🇨🇷'], ['República Dominicana', '🇩🇴'], ['Puerto Rico', '🇵🇷'], ['Cuba', '🇨🇺'], ['Guatemala', '🇬🇹'],
    ['Honduras', '🇭🇳'], ['El Salvador', '🇸🇻'], ['Nicaragua', '🇳🇮'], ['USA', '🇺🇸'], ['Canada', '🇨🇦'], ['Brasil', '🇧🇷'],
    ['Italia', '🇮🇹'], ['France', '🇫🇷'], ['Portugal', '🇵🇹'], ['United Kingdom', '🇬🇧'], ['Deutschland', '🇩🇪'],
    ['日本 Japan', '🇯🇵'], ['Philippines', '🇵🇭'], ['العالم العربي / Arab world', '🌍'], ['Other / Otro', '🌐']
  ];
  var ROBOTS = ['Mazinger Z', 'Great Mazinger', 'Grendizer', 'Kotetsu Jeeg · El Vengador', 'Gaiking · El Gladiador',
    'Gakeen · Supermagnetrón', 'Starzinger · El Galáctico', 'Dai Apolon', 'Aphrodite A', 'Diana A', 'Rhein X1', 'Getter Robo', 'Voltes V', 'Other / Otro'];
  var flagOf = {}; COUNTRIES.forEach(function (c) { flagOf[c[0]] = c[1]; });

  var form = document.getElementById('gb-form');
  var country = document.getElementById('gb-country');
  var robot = document.getElementById('gb-robot');
  var msg = document.getElementById('gb-msg');
  var status = document.getElementById('gb-status');
  var list = document.getElementById('gb-entries');
  var empty = document.getElementById('gb-empty');
  var configured = true;
  var entries = [];

  COUNTRIES.forEach(function (c) { country.add(new Option(c[1] + ' ' + c[0], c[0])); });
  ROBOTS.forEach(function (r) { robot.add(new Option(r, r)); });
  msg.addEventListener('input', function () { document.getElementById('gb-count').textContent = msg.value.length; });

  function say(text, ok) {
    status.style.display = 'block';
    status.textContent = text;
    status.style.borderColor = ok ? 'rgba(25,195,255,.5)' : 'rgba(230,25,46,.6)';
  }

  function render() {
    list.innerHTML = '';
    if (!configured) {
      empty.style.display = 'block';
      empty.textContent = GM.t('The guestbook is being installed in the hangar. Come back soon to sign it!',
        '¡El libro de visitas se está instalando en el hangar. Vuelve pronto para firmarlo!');
      return;
    }
    empty.style.display = entries.length ? 'none' : 'block';
    empty.textContent = GM.t('No signatures yet — be the first pilot!', 'Aún no hay firmas — ¡sé el primer piloto!');
    var locale = GM.getLang() === 'es' ? 'es-VE' : 'en-GB';
    entries.forEach(function (e, i) {
      var card = document.createElement('article');
      card.className = 'entry';
      card.style.setProperty('--r', ((i * 37) % 5 - 2) + 'deg');
      var h = document.createElement('h4'); h.textContent = e.name;
      var meta = document.createElement('div'); meta.className = 'meta';
      var d = new Date(e.date);
      meta.textContent = (flagOf[e.country] || '🌐') + ' ' + (e.country || '') + ' · ' + (isNaN(d) ? '' : d.toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' }));
      var p = document.createElement('p'); p.textContent = e.message;
      card.append(h, meta, p);
      if (e.robot) { var f = document.createElement('span'); f.className = 'fav'; f.textContent = '🤖 ' + e.robot; card.append(f); }
      list.appendChild(card);
    });
  }

  function stats(total) {
    document.getElementById('gb-total').textContent = total || entries.length;
    var set = {}; entries.forEach(function (e) { if (e.country) set[e.country] = 1; });
    document.getElementById('gb-countries').textContent = Object.keys(set).length;
  }

  async function load() {
    try {
      var r = await fetch('/api/guestbook');
      var data = await r.json();
      configured = data.configured !== false;
      entries = data.entries || [];
      render(); stats(data.total);
    } catch (e) {
      configured = false; render();
    }
  }

  form.addEventListener('submit', async function (ev) {
    ev.preventDefault();
    var body = Object.fromEntries(new FormData(form).entries());
    body.lang = GM.getLang();
    if ((body.name || '').trim().length < 2 || (body.message || '').trim().length < 3) {
      return say(GM.t('Please write your name and a short message.', 'Escribe tu nombre y un mensaje corto.'), false);
    }
    var btn = form.querySelector('button[type=submit]'); btn.disabled = true;
    try {
      var r = await fetch('/api/guestbook', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      var data = await r.json().catch(function () { return {}; });
      if (r.ok && data.ok) {
        say(GM.t('Signed! Thanks for flying with us, pilot. 🚀', '¡Firmado! Gracias por volar con nosotros, piloto. 🚀'), true);
        form.reset(); document.getElementById('gb-count').textContent = 0;
        if (data.entry) { entries.unshift(data.entry); render(); stats(); }
      } else {
        var m = {
          'slow-down': GM.t('One signature per minute, pilot. Try again shortly.', 'Una firma por minuto, piloto. Inténtalo en un momento.'),
          'links': GM.t('Links are not allowed in the guestbook.', 'No se permiten enlaces en el libro de visitas.'),
          'not-configured': GM.t('The guestbook is not active yet.', 'El libro de visitas aún no está activo.')
        }[data.error];
        say(m || GM.t('Something went wrong. Please try again.', 'Algo salió mal. Inténtalo de nuevo.'), false);
      }
    } catch (e) {
      say(GM.t('Connection lost. Please try again.', 'Se perdió la conexión. Inténtalo de nuevo.'), false);
    }
    btn.disabled = false;
  });

  document.addEventListener('langchange', render);
  load();
})();
