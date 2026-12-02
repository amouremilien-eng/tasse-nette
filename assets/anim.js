// Tasse Nette · animations douces, communes à toutes les pages.
// Rien n'est masqué sans JavaScript ; tout est coupé si le visiteur a demandé « réduire les animations ».
(() => {
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = `
.tn-r{opacity:0;transform:translateY(18px);transition:opacity .7s cubic-bezier(.2,.7,.2,1),transform .7s cubic-bezier(.2,.7,.2,1);transition-delay:var(--d,0s)}
.tn-r.tn-in{opacity:1;transform:none}
.cards a,.k,.d,.note,.card,.box,.guides li,details,.encart{transition:transform .35s cubic-bezier(.2,.7,.2,1),box-shadow .35s,outline-color .2s}
.cards a:hover,.d:hover,.card:hover,.box:hover,.guides li:hover{transform:translateY(-4px);box-shadow:0 14px 28px -18px #6b4226aa}
.k:hover,.note:hover{transform:translateY(-3px) rotate(-.4deg)}
.btn,button,.tabs a{transition:transform .15s,box-shadow .25s,background-color .25s,color .25s}
.btn:hover{transform:translateY(-2px);box-shadow:0 10px 22px -12px #6b4226}.btn:active,button:active{transform:scale(.97)}
.btn{position:relative;overflow:hidden}.btn::after{content:"";position:absolute;inset:0;background:linear-gradient(110deg,transparent 30%,#ffffff55 50%,transparent 70%);transform:translateX(-120%)}
.btn:hover::after{transform:translateX(120%);transition:transform .8s}
details[open] > :not(summary){animation:tn-ouvre .4s cubic-bezier(.2,.7,.2,1)}
summary{transition:color .2s}summary:hover{color:var(--coffee)}
@keyframes tn-ouvre{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
.tn-bump{animation:tn-bump .45s cubic-bezier(.2,.7,.2,1)}
@keyframes tn-bump{40%{transform:scale(1.08);color:var(--crema-t,#ba7932)}}
.k b{transform-origin:left center}
.tn-vapeur{display:inline-block;vertical-align:-4px;margin-right:6px}
.tn-vapeur path{stroke:currentColor;fill:none;stroke-width:1.6;stroke-linecap:round;opacity:0;animation:tn-vap 3.2s ease-in-out infinite}
.tn-vapeur path:nth-child(2){animation-delay:1s}.tn-vapeur path:nth-child(3){animation-delay:2s}
@keyframes tn-vap{0%{opacity:0;transform:translateY(4px)}35%{opacity:.8}100%{opacity:0;transform:translateY(-7px)}}
.bar i{animation:tn-pop .5s cubic-bezier(.3,1.6,.5,1)}@keyframes tn-pop{from{transform:translateX(-50%) scale(.2)}}
.hero h1 em{background:linear-gradient(transparent 62%,#d39a5c40 62%) no-repeat;background-size:0 100%;animation:tn-surligne 1.1s .5s cubic-bezier(.6,0,.2,1) forwards}
@keyframes tn-surligne{to{background-size:100% 100%}}
.logo,.brand{display:inline-block;transition:transform .3s}.logo:hover,.brand:hover{transform:rotate(-2deg) scale(1.03)}
a.brand{display:inline-flex!important;align-items:center;gap:9px}a.brand::before{content:"";width:28px;height:28px;flex:none;border-radius:8px;background:#6b4226 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cpath d='M16 26h28v10a14 14 0 0 1-28 0z' fill='%23fff3e3'/%3E%3Cpath d='M44 29h3a5 5 0 0 1 0 10h-4' fill='none' stroke='%23fff3e3' stroke-width='3.5'/%3E%3Cpath d='M25 14c-2 3 2 5 0 8M33 14c-2 3 2 5 0 8' stroke='%23d39a5c' stroke-width='3' fill='none' stroke-linecap='round'/%3E%3C/svg%3E") center/100% no-repeat;box-shadow:0 4px 10px -6px #6b4226}
.tn-entre{opacity:0;animation:tn-monte .8s cubic-bezier(.2,.7,.2,1) forwards;animation-delay:calc(var(--i,0)*.12s + .05s)}
.tn-entre-v{animation:tn-pose 1s .35s cubic-bezier(.2,.8,.2,1) both}
@keyframes tn-monte{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
@keyframes tn-pose{from{opacity:0;transform:translateY(30px) scale(.97)}}
@media (prefers-reduced-motion: reduce){*,*::before,*::after{animation:none!important;transition:none!important}.tn-r{opacity:1;transform:none}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  // Menu : page en cours mise en avant, ombre de la barre collante au défilement.
  const chemin = location.pathname;
  document.querySelectorAll('header.top nav a').forEach(a => {
    const h = a.getAttribute('href') || '';
    if (h === '/guides/' && (chemin.startsWith('/guides/') || chemin.startsWith('/cout-de-revient/'))) a.setAttribute('aria-current', 'page');
  });
  const barre = document.querySelector('header.top');
  if (barre) { const f = () => barre.classList.toggle('tn-colle', scrollY > 8); addEventListener('scroll', f, { passive: true }); f(); }
  // Barre de lecture (guides) et bouton « retour en haut » (pages longues).
  const art = document.querySelector('article.art');
  let prog = null, haut = null;
  if (art) { prog = document.createElement('div'); prog.className = 'tn-prog'; prog.setAttribute('aria-hidden', 'true'); document.body.appendChild(prog); }
  if (document.documentElement.scrollHeight > innerHeight * 2.5) {
    haut = document.createElement('button'); haut.className = 'tn-haut'; haut.type = 'button'; haut.setAttribute('aria-label', 'Revenir en haut de la page');
    haut.addEventListener('click', () => scrollTo({ top: 0, behavior: calme ? 'auto' : 'smooth' }));
    document.body.appendChild(haut);
  }
  let tic = 0;
  const suit = () => { tic = 0;
    if (prog) { const r = art.getBoundingClientRect(), tot = r.height - innerHeight; prog.style.setProperty('--p', Math.max(0, Math.min(1, tot > 0 ? -r.top / tot : 1))); }
    if (haut) haut.classList.toggle('on', scrollY > innerHeight * 1.2 && !(document.querySelector('.colle.on')));
  };
  if (prog || haut) { addEventListener('scroll', () => { if (!tic) tic = requestAnimationFrame(suit); }, { passive: true }); suit(); }

  // Onglets à boutons : indicateur qui glisse sous l'onglet actif.
  document.querySelectorAll('.tabs[role="tablist"]').forEach(t => {
    const place = () => { const b = t.querySelector('[aria-selected="true"]'); if (!b) return;
      t.style.setProperty('--x', b.offsetLeft + 'px'); t.style.setProperty('--w', b.offsetWidth + 'px'); };
    t.classList.add('tn-glisse'); place();
    new MutationObserver(place).observe(t, { attributes: true, subtree: true, attributeFilter: ['aria-selected'] });
    addEventListener('resize', place);
  });
  if (calme) return;


  // 5. Haut de page animé : compteurs [data-compte] et ticket qui penche sous la souris.
  document.querySelectorAll('[data-compte]').forEach(el => {
    const fin = parseFloat(el.dataset.compte), dec = +(el.dataset.dec || 0), suf = el.dataset.suf || '', d0 = +(el.dataset.delai || 1200);
    const ecrit = v => el.textContent = v.toLocaleString('fr-FR', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf;
    ecrit(0);
    setTimeout(() => { const t0 = performance.now(); const pas = t => { const p = Math.min(1, (t - t0) / 1000); ecrit(fin * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(pas); }; requestAnimationFrame(pas); }, d0);
  });
  if (matchMedia('(hover:hover)').matches) document.querySelectorAll('.tn-hero .tn-visu').forEach(v => {
    const base = v.classList.contains('ticket') && innerWidth > 860 ? ' rotate(1.5deg)' : '';
    v.parentElement.addEventListener('mousemove', e => { const r = v.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      v.classList.add('tn-penche'); v.style.transform = `perspective(900px) rotateY(${(x * 7).toFixed(2)}deg) rotateX(${(-y * 5).toFixed(2)}deg)` + base; });
    v.parentElement.addEventListener('mouseleave', () => { v.classList.remove('tn-penche'); v.style.transform = ''; });
  });

  // 6. Pages sans visuel dédié : le haut de page entre en cascade, et le bloc voisin se pose.
  if (!document.querySelector('.tn-hero, .ticket')) {
    const h1 = document.querySelector('h1');
    if (h1 && h1.parentElement) {
      const bloc = h1.parentElement, kids = [];
      for (const el of bloc.children) { if (el.matches('h2, section, script, style') || kids.length > 4) break; if (el.matches('nav.crumb')) continue; kids.push(el); }
      kids.forEach((el, i) => { el.style.setProperty('--i', i); el.classList.add('tn-entre'); });
      const voisin = bloc.nextElementSibling;
      if (!bloc.matches('article, main, body, .wrap') && voisin && !voisin.matches('script, style')) voisin.classList.add('tn-entre-v');
    }
  }

  // 1. Apparition au défilement : uniquement ce qui est sous la ligne de flottaison au chargement.
  const sel = ['main > section', 'main > .final', '.wrap > section', '.wrap > .sec', '.art > h2', '.art > .tablewrap', '.art > .encart', '.art > ul',
    '.cards > a', '.steps > li', '.kpis > *', '.drinks > *', '.notes > *', '.guides > li', 'details', '.bottom > *', '.two > *', '.card', '.box'].join(',');
  const els = [...document.querySelectorAll(sel)].filter(e => e.getBoundingClientRect().top > innerHeight * .92);
  if ('IntersectionObserver' in window && els.length) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.classList.add('tn-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    els.forEach(e => {
      const frere = e.parentElement ? [...e.parentElement.children].filter(x => els.includes(x)).indexOf(e) : 0;
      e.style.setProperty('--d', Math.min(frere, 5) * 0.08 + 's');
      e.classList.add('tn-r'); io.observe(e);
    });
  }

  // 2. Petite vapeur au-dessus de l'accroche manuscrite du haut de page.
  const h = document.querySelector('.hero .hand, .art > .hand');
  if (h) h.insertAdjacentHTML('afterbegin', '<svg class="tn-vapeur" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 14c-2-3 2-4 0-7"/><path d="M8 14c-2-3 2-4 0-7"/><path d="M12 14c-2-3 2-4 0-7"/></svg>');

  // 3. Les chiffres qui changent (calculateur, indicateurs) font un petit rebond.
  const bump = new MutationObserver(ms => ms.forEach(m => { const b = m.target.nodeType === 1 ? m.target : m.target.parentElement; if (!b) return; b.classList.remove('tn-bump'); void b.offsetWidth; b.classList.add('tn-bump'); }));
  setTimeout(() => document.querySelectorAll('.res b, .k b').forEach(b => bump.observe(b, { childList: true, characterData: true, subtree: true })), 600);

  // 4. Compteur : les gros chiffres des indicateurs montent de 0 à leur valeur quand ils apparaissent.
  const compte = b => {
    const fin = b.textContent, m = fin.match(/\d[\d\s ]*(?:,\d+)?/); if (!m) return;
    const n = parseFloat(m[0].replace(/[\s ]/g, '').replace(',', '.')), dec = (m[0].split(',')[1] || '').length; if (!n) return;
    const t0 = performance.now(), D = 900;
    const pas = t => { const p = Math.min(1, (t - t0) / D), v = n * (1 - Math.pow(1 - p, 3));
      b.textContent = p < 1 ? fin.replace(m[0], v.toLocaleString('fr-FR', { minimumFractionDigits: dec, maximumFractionDigits: dec })) : fin;
      if (p < 1) requestAnimationFrame(pas); };
    requestAnimationFrame(pas);
  };
  if ('IntersectionObserver' in window) setTimeout(() => {
    const io2 = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { bump.disconnect(); compte(e.target); io2.unobserve(e.target);
      setTimeout(() => document.querySelectorAll('.res b, .k b').forEach(b => bump.observe(b, { childList: true, characterData: true, subtree: true })), 1000); } }));
    document.querySelectorAll('.k b').forEach(b => io2.observe(b));
  }, 400);
})();
