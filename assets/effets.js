// Tasse Nette · scènes de l'accueil.
// Fluidité : une seule boucle au défilement, positions mesurées une fois (au chargement et au
// redimensionnement), puis on n'écrit que des transform / opacity / classes. Rien n'est lu dans la boucle.
(() => {
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = s => document.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const borne = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
  const eur = x => x.toFixed(2).replace('.', ',') + ' €';

  /* ——— Origines : fiche avec grain en 3D (36 vues), prix modifiable ——— */
  const O = {
    ethiopie: { nom: 'Éthiopie', type: 'Café de spécialité · Yirgacheffe', desc: 'Floral et lumineux. Des notes de jasmin et d’agrumes, une tasse très claire : superbe en filtre, à réserver aux boissons où il se goûte.', notes: ['Jasmin', 'Bergamote', 'Pêche'], esp: 'Arabica · Heirloom', proc: 'Lavé', torr: 'Claire', alt: '1 900 – 2 200 m', kilo: 28 },
    bresil: { nom: 'Brésil', type: 'Café de qualité · Cerrado Mineiro', desc: 'Rond et doux, peu acide, régulier d’une récolte à l’autre : la base de nombreux mélanges espresso, et l’un des moins chers.', notes: ['Chocolat', 'Noisette', 'Caramel'], esp: 'Arabica · Bourbon, Catuaí', proc: 'Nature', torr: 'Moyenne-foncée', alt: '900 – 1 250 m', kilo: 16 },
    colombie: { nom: 'Colombie', type: 'Café de qualité · Huila', desc: 'Équilibré et juteux. Une acidité de fruit rouge portée par un sucré de canne : polyvalent en espresso comme en filtre.', notes: ['Fruits rouges', 'Panela', 'Cacao'], esp: 'Arabica · Caturra, Castillo', proc: 'Lavé', torr: 'Moyenne', alt: '1 500 – 2 000 m', kilo: 22 },
    inde: { nom: 'Inde', type: 'Mélange pour bar · Karnataka', desc: 'Corsé, avec une belle crème : souvent ajouté en petite part dans un mélange pour donner du corps à moindre coût.', notes: ['Épices', 'Cacao amer', 'Boisé'], esp: 'Robusta · Kaapi Royale', proc: 'Lavé', torr: 'Foncée', alt: '800 – 1 100 m', kilo: 13 }
  };
  const boite = $('#fx-boite');
  if (boite) {
    const g = id => document.getElementById(id), v3d = g('fx-3d'), prix = g('fx-b-prix');
    let angle = 0, z = 1, auto = 0, glisse = null;
    const vue = () => { const f = ((Math.round(angle / 10) % 36) + 36) % 36; v3d.style.backgroundPosition = `${(f % 6) * 20}% ${Math.floor(f / 6) * 20}%`; };
    const tourne = () => { if (glisse === null && !calme) { angle += .45; vue(); } auto = requestAnimationFrame(tourne); };
    const calc = () => { const k = parseFloat(String(prix.value).replace(',', '.')) || 0, t = k * .018; g('fx-b-tasse').textContent = k ? eur(t) : '–'; g('fx-b-jour').textContent = k ? eur(t * 150) : '–'; };
    prix.addEventListener('input', calc);
    v3d.addEventListener('pointerdown', e => { glisse = e.clientX; v3d.setPointerCapture(e.pointerId); });
    v3d.addEventListener('pointermove', e => { if (glisse === null) return; angle -= (e.clientX - glisse) * 1.1; glisse = e.clientX; vue(); });
    const lache = () => { glisse = null; };
    v3d.addEventListener('pointerup', lache); v3d.addEventListener('pointercancel', lache);
    v3d.addEventListener('wheel', e => { e.preventDefault(); z = borne(z - e.deltaY * .0015, .7, 1.6); v3d.style.setProperty('--z', z); }, { passive: false });
    let pince = 0;
    v3d.addEventListener('touchmove', e => { if (e.touches.length !== 2) return; const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); if (pince) { z = borne(z * d / pince, .7, 1.6); v3d.style.setProperty('--z', z); } pince = d; }, { passive: true });
    v3d.addEventListener('touchend', () => { pince = 0; });
    $$('[data-fx-origines] button').forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.o, o = O[k]; if (!o) return;
      v3d.style.backgroundImage = `url(/assets/effets/tour-${k}.webp)`; angle = 0; z = 1; v3d.style.setProperty('--z', 1); vue();
      g('fx-b-nom').textContent = o.nom; g('fx-b-type').textContent = o.type; g('fx-b-desc').textContent = o.desc;
      g('fx-b-notes').innerHTML = o.notes.map(n => `<span>${n}</span>`).join('');
      g('fx-b-dl').innerHTML = `<div><dt>Espèce</dt><dd>${o.esp}</dd></div><div><dt>Process</dt><dd>${o.proc}</dd></div><div><dt>Torréfaction</dt><dd>${o.torr}</dd></div><div><dt>Altitude</dt><dd>${o.alt}</dd></div>`;
      prix.value = o.kilo.toFixed(2); calc();
      if (boite.showModal) boite.showModal(); else boite.setAttribute('open', '');
      cancelAnimationFrame(auto); auto = requestAnimationFrame(tourne);
      window.tnEvent && tnEvent('origine_vue', { origine: k });
    }));
    const ferme = () => { cancelAnimationFrame(auto); boite.close ? boite.close() : boite.removeAttribute('open'); };
    boite.querySelector('.ferme').addEventListener('click', ferme);
    boite.addEventListener('click', e => { if (e.target === boite) ferme(); });
    boite.addEventListener('close', () => cancelAnimationFrame(auto));
  }

  if (calme) return;
  document.documentElement.classList.add('fx-on');

  /* ——— Apparitions (une fois) ——— */
  const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; const t = e.target; t.classList.add('fx-in'); io.unobserve(t);
    if (t.classList.contains('fx-net')) setTimeout(() => t.classList.add('fx-fini'), 900); }), { rootMargin: '0px 0px -10% 0px' });
  $$('section.s h2, .fx-grain-t h2, .final h2').forEach(h => { h.classList.add('fx-net'); io.observe(h); });
  const vague = (sel, pas) => $$(sel).forEach((x, i) => { x.classList.add('fx-monte'); x.style.setProperty('--d', (i * pas).toFixed(2) + 's'); io.observe(x); });
  vague('#outils .cards a', .08); vague('.steps li', .1); vague('.promesses>div', .12); vague('.fx-va-tete .va-liste li', .07); vague('.fx-origines button', .08);

  /* ——— Terminal : la carte touche, la vente part dans le tableau de bord ——— */
  const tpe = $('[data-fx-tpe]'), demo = $('[data-fx-demo]');
  if (tpe && demo) {
    const k = $$('#tdb .tdb-k b'), auj = $('#tdb .tdb-barres i:last-child'), mt = $('[data-fx-montant]'), pr = $('[data-fx-produit]');
    const ventes = [['Cappuccino', 4.2, 3.25], ['Espresso', 1.8, 1.45], ['Latte', 4.5, 3.4], ['Chai latte', 4.8, 3.1]];
    let n = 168, m = 412, h = 80, i = 0, actif = false, t1 = 0;
    const cycle = () => {
      const [nom, p, mg] = ventes[i++ % ventes.length];
      mt.textContent = eur(p); pr.textContent = nom;
      tpe.classList.remove('paye'); tpe.classList.add('touche');
      setTimeout(() => { tpe.classList.add('paye'); tpe.classList.remove('touche'); demo.classList.remove('envoi'); void demo.offsetWidth; demo.classList.add('envoi'); }, 1100);
      setTimeout(() => { n++; m = Math.round(m + mg); h = h >= 96 ? 78 : h + 3;
        k[0].textContent = m + ' €'; k[1].textContent = n; auj.style.height = h + '%';
        [k[0], k[1]].forEach(x => { x.classList.remove('fx-pouls'); void x.offsetWidth; x.classList.add('fx-pouls'); }); }, 1800);
      setTimeout(() => tpe.classList.remove('paye'), 3300);
      if (actif) t1 = setTimeout(cycle, 4200);
    };
    new IntersectionObserver(([e]) => { actif = e.isIntersecting; clearTimeout(t1); if (actif) t1 = setTimeout(cycle, 500); }, { threshold: .35 }).observe(demo);
  }

  /* ——— Cartes des outils : inclinaison sous la souris ——— */
  if (matchMedia('(hover:hover)').matches) $$('#outils .cards a').forEach(a => {
    a.addEventListener('pointermove', e => { const r = a.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      a.style.transform = `perspective(700px) rotateY(${(x * 8).toFixed(1)}deg) rotateX(${(-y * 8).toFixed(1)}deg) translateY(-6px)`; });
    a.addEventListener('pointerleave', () => { a.style.transform = ''; });
  });

  /* ——— Tout ce qui suit le défilement ——— */
  const hero = $('[data-fx-hero]'), recit = $('[data-fx-recit]'), grain = $('[data-fx-grain]'), defile = $('[data-fx-defile]'), fin = $('.final.fx-plein');
  const R = recit && { verse: recit.querySelector('.fx-r-verse'), latte: recit.querySelector('.fx-r-latte'), etapes: $$('.fx-etape', recit), lignes: $$('.fx-fiche li', recit), points: $$('.fx-points i', recit) };
  const G = grain && { z: grain.querySelector('.fx-tourne-z'), t: grain.querySelector('.fx-tourne'), pts: $$('.fx-pt', grain), fin: grain.querySelector('.fx-grain-fin') };
  const lignes = defile ? $$('.fx-ligne', defile) : [];
  const bords = $$('.fx-bords img'), tdb3d = $('.fx-tdb-3d'), finFond = fin && fin.querySelector('.fx-fin-fond');
  let M = {}, vh = innerHeight;
  const haut = el => { let y = 0; for (let e = el; e; e = e.offsetParent) y += e.offsetTop; return y; };
  const mesure = () => {
    vh = innerHeight;
    const zone = el => el ? { t: haut(el), h: el.offsetHeight } : null;
    M = { recit: zone(recit), grain: zone(grain), defile: zone(defile), demo: zone(demo), fin: zone(fin),
      bords: bords.map(b => zone(b.closest('section'))), lw: lignes.map(l => l.scrollWidth) };
    tic || (tic = requestAnimationFrame(maj));
  };
  let etape = -1, frame = -1, tic = 0, joue = null;
  const pres = z => z && scrollY + vh > z.t - 200 && scrollY < z.t + z.h + 200;
  const maj = () => {
    tic = 0; const y = scrollY;
    if (hero && y < vh * 1.3) { const p = borne(y / (vh * .9));
      hero.style.setProperty('--hs', (1 + p * 1.4).toFixed(3)); hero.style.setProperty('--hy', (p * vh * .3).toFixed(1) + 'px'); hero.style.setProperty('--ho', (1 - p * 1.2).toFixed(3)); }
    if (R && pres(M.recit)) { const p = borne((y - M.recit.t) / (M.recit.h - vh)), e = p < .36 ? 0 : p < .68 ? 1 : 2;
      const sv = borne((p - .26) / .12);
      R.verse.style.opacity = (1 - sv).toFixed(3); R.verse.style.transform = `translate3d(0,${(-sv * 8).toFixed(2)}vh,0) scale(${(1 + sv * .15).toFixed(3)})`;
      R.latte.style.opacity = sv.toFixed(3); R.latte.style.transform = `scale(${(1.35 - borne((p - .3) / .7) * .45).toFixed(3)}) rotate(${(p * 30).toFixed(2)}deg)`;
      const j = p < .34 && p >= 0; if (j !== joue) { joue = j; recit.classList.toggle('fx-joue', j); }
      if (e !== etape) { etape = e; R.etapes.forEach((x, i) => x.classList.toggle('on', i === e)); R.points.forEach((x, i) => x.classList.toggle('on', i === e)); R.lignes.forEach(li => li.classList.toggle('on', +li.dataset.l <= e)); }
    } else if (joue) { joue = false; recit.classList.remove('fx-joue'); }
    if (G && M.grain && scrollY + vh * 2 > M.grain.t) grain.classList.add('fx-charge');
    if (G && pres(M.grain)) { const p = borne((y - M.grain.t) / (M.grain.h - vh));
      const f = Math.floor(borne(p / .72) * 35.99 * 1.5) % 36;
      if (f !== frame) { frame = f; G.t.style.backgroundPosition = `${(f % 6) * 20}% ${Math.floor(f / 6) * 20}%`; }
      G.pts.forEach((x, i) => x.classList.toggle('on', p > .1 + i * .19 && p < .74));
      const s = borne((p - .72) / .2);
      G.z.style.setProperty('--gs', (1 - s * .55).toFixed(3)); G.z.style.setProperty('--gy', (-s * vh * .42).toFixed(1) + 'px'); G.z.style.setProperty('--go', (1 - s * 1.1).toFixed(3));
      G.fin.classList.toggle('on', p > .8);
    }
    if (pres(M.defile)) { const k = (y + vh - M.defile.t) / (vh + M.defile.h);
      lignes.forEach((l, i) => { const v = +l.dataset.v, w = M.lw[i] * .5; l.style.setProperty('--dx', ((v > 0 ? -.5 : -.05) * w + k * .45 * w * v).toFixed(1) + 'px'); }); }
    if (tdb3d && pres(M.demo)) { const p = borne((y + vh - M.demo.t) / (vh * .9));
      tdb3d.style.setProperty('--tx', (16 - p * 12).toFixed(2) + 'deg'); tdb3d.style.setProperty('--ty', (-14 + p * 10).toFixed(2) + 'deg'); }
    bords.forEach((b, i) => { const z = M.bords[i]; if (!pres(z)) return; const c = (y + vh / 2 - (z.t + z.h / 2)), pv = +b.dataset.p || .3;
      b.style.setProperty('--py', (-c * pv).toFixed(1) + 'px'); b.style.setProperty('--pr', (c * pv * .12).toFixed(1) + 'deg'); });
    if (finFond && pres(M.fin)) { const p = (y + vh - M.fin.t) / (vh + M.fin.h); finFond.style.setProperty('--fy', ((1 - p) * 60).toFixed(1) + 'px'); }
  };
  addEventListener('scroll', () => { if (!tic) tic = requestAnimationFrame(maj); }, { passive: true });
  let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(mesure, 120); });
  addEventListener('load', mesure); document.fonts && document.fonts.ready.then(mesure);
  mesure();
})();
