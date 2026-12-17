/* Adds a Google Gemini AI explanation button to the reactor panel. */
(function () {
  var modal = document.getElementById('hypo-modal'); if (!modal) return;
  var busy = false;
  function lang() { return window.CHEM_LANGUAGE || (function () { try { return localStorage.getItem('chemlab.language') === 'ar' ? 'ar' : 'en'; } catch (e) { return 'en'; } })(); }
  function L(ar, en) { return lang() === 'ar' ? ar : en; }

  // Add the buttons once per rendered result.
  function decorate() {
    var p = document.getElementById('hypo-panel');
    if (!p || p.querySelector('.voice-row') || !p.querySelector('.hypo-safe')) return;
    mo.disconnect();
    var row = document.createElement('div'); row.className = 'voice-row';
    row.innerHTML = '<button type="button" class="voice-btn" data-v="ai">🤖 ' + L('اسأل الذكاء الاصطناعي', 'Ask AI') + '</button>' +
      '<span class="voice-status" role="status"></span>';
    p.appendChild(row);
    var st = row.querySelector('.voice-status');
    row.addEventListener('click', function (ev) {
      var v = ev.target.getAttribute && ev.target.getAttribute('data-v');
      if (v === 'ai' && !busy) ask(p, st);
    });
    observe();
  }

  // Ask Gemini (through our server) for an educational summary of the chosen pair, then read it.
  function ask(p, st) {
    function name(id) { var o = document.getElementById(id); return o && o.options[o.selectedIndex] ? o.options[o.selectedIndex].text : ''; }
    busy = true; st.textContent = L('يفكر…', 'Thinking…');
    fetch('/api/explain', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ a: name('hypo-a'), b: name('hypo-b'), lang: lang() }) })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) {
        var box = p.querySelector('.voice-ai') || p.appendChild(document.createElement('p')); box.className = 'voice-ai';
        box.textContent = '🤖 ' + d.text + ' ' + L('(شرح الذكاء الاصطناعي: راجعه مع المعلم)', '(AI explanation: verify with your teacher)');
        busy = false; st.textContent = '';
      })
      .catch(function () { busy = false; st.textContent = L('الذكاء الاصطناعي غير متاح الآن.', 'AI is unavailable right now.'); });
  }

  var mo = new MutationObserver(decorate);
  function observe() { mo.observe(modal, { childList: true, subtree: true }); }
  observe();
})();
