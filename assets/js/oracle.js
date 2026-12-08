/* Mecha Oracle chat — talks to /api/ask (Groq, key kept on the server) */
(function () {
  'use strict';
  var log = document.getElementById('chat-log');
  var form = document.getElementById('chat-form');
  var input = document.getElementById('chat-input');
  var chips = document.getElementById('oracle-chips');
  if (!log || !form) return;

  var history = []; // [{role:'user'|'assistant', content}] — last turns only
  var busy = false;

  var SUGGEST = {
    en: ['Who piloted Great Mazinger?', 'What was "El Gladiador" called in Japan?', 'Which series made up the Festival de los Robots?', 'How does Kotetsu Jeeg combine?', 'What is Super Alloy Z?'],
    es: ['¿Quién piloteaba el Gran Mazinger?', '¿Cómo se llamaba "El Gladiador" en Japón?', '¿Qué series formaban el Festival de los Robots?', '¿Cómo se arma Kotetsu Jeeg?', '¿Qué es la Aleación Z?']
  };

  function add(role, text) {
    var d = document.createElement('div');
    d.className = 'msg ' + (role === 'user' ? 'me' : 'bot');
    d.textContent = text;
    log.appendChild(d);
    log.scrollTop = log.scrollHeight;
    return d;
  }

  function greet() {
    log.innerHTML = '';
    add('bot', GM.t(
      'Pilder on! I am the Mecha Oracle. Ask me about Mazinger Z, Go Nagai, Grendizer, Gaiking, Starzinger or any super robot of your childhood.',
      '¡Pilder acoplado! Soy el Oráculo Mecha. Pregúntame sobre Mazinger Z, Go Nagai, Grendizer, Gaiking, Starzinger o cualquier super robot de tu infancia.'
    ));
    chips.innerHTML = '';
    SUGGEST[GM.getLang()].forEach(function (q) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = q;
      b.onclick = function () { ask(q); };
      chips.appendChild(b);
    });
  }

  async function ask(q) {
    q = (q || '').trim();
    if (!q || busy) return;
    busy = true;
    add('user', q);
    input.value = '';
    var pending = add('bot', '');
    pending.classList.add('typing');
    try {
      var res = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ question: q, lang: GM.getLang(), history: history.slice(-6) })
      });
      var data = await res.json().catch(function () { return {}; });
      var answer = data.answer || data.error ||
        GM.t('The Oracle lost its signal. Please try again in a minute.', 'El Oráculo perdió la señal. Inténtalo de nuevo en un minuto.');
      pending.classList.remove('typing');
      pending.textContent = answer;
      if (data.answer) {
        history.push({ role: 'user', content: q }, { role: 'assistant', content: data.answer });
      }
    } catch (e) {
      pending.classList.remove('typing');
      pending.textContent = GM.t('Connection lost. Is the Oracle deployed with its API key?', 'Se perdió la conexión. ¿Está el Oráculo desplegado con su clave API?');
    }
    log.scrollTop = log.scrollHeight;
    busy = false;
  }

  form.addEventListener('submit', function (e) { e.preventDefault(); ask(input.value); });
  document.addEventListener('langchange', function () { history = []; greet(); });
  greet();
})();
