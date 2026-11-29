// Tasse Nette · « Posez votre question » : enregistrée dans Supabase (table questions, dépôt seul, aucune lecture publique).
(function () {
  const URL_Q = 'https://dbwqlvbkvjamxixkwegq.supabase.co/rest/v1/questions', KEY = 'sb_publishable_jcYvCiPOoIRaX6n7nlKv0Q_gnPJpnb-';
  const css = '.tnq{background:var(--paper,#fffaf1);border-radius:20px;padding:22px 24px;margin-top:18px}.tnq h3{font-family:Fraunces,Georgia,serif;font-size:21px;margin:0 0 4px}.tnq p{margin:0 0 12px;color:var(--soft,#7d6655);font-size:14.5px}.tnq form{display:flex;gap:10px;flex-wrap:wrap}.tnq textarea{flex:1 1 320px;min-height:54px;font:16px Inter,system-ui,sans-serif;padding:12px 14px;border:1.5px solid rgba(107,66,38,.18);border-radius:12px;resize:vertical;color:#3a281d}.tnq textarea:focus{outline:none;border-color:#d39a5c}.tnq button{border:0;border-radius:999px;background:#6b4226;color:#fff8ee;font:600 15px Inter,sans-serif;padding:12px 20px;cursor:pointer;align-self:flex-end}.tnq .ok{color:#4d6b3f;font-weight:600}';
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: css }));
  document.querySelectorAll('[data-tn-question]').forEach((box) => {
    box.classList.add('tnq');
    box.innerHTML = '<h3>Une autre question ?</h3><p>Posez-la ici, sans inscription. On y répond dans nos guides.</p><form id="question" novalidate><label for="tnq-t" style="position:absolute;left:-9999px">Votre question</label><textarea id="tnq-t" maxlength="500" placeholder="Ex. : à combien vendre un latte au lait d’avoine ?"></textarea><input name="site" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px"><button>Envoyer</button></form>';
    const f = box.querySelector('form');
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const q = f.querySelector('textarea').value.trim();
      if (f.site.value || q.length < 5) return;
      f.querySelector('button').disabled = true;
      try {
        const r = await fetch(URL_Q, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify({ question: q.slice(0, 500), page: location.pathname.slice(0, 200) }) });
        if (!r.ok) throw 0;
        f.outerHTML = '<p class="ok">Merci, votre question est bien arrivée.</p>';
      } catch (x) { f.querySelector('button').disabled = false; }
    });
  });
})();
