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

  /* ——— Scènes qui jouent seules, en fond (le défilement n'est jamais piloté) ——— */
  const vu = (el, f, marge = '0px') => el && new IntersectionObserver(([e]) => f(e.isIntersecting), { rootMargin: marge, threshold: .2 }).observe(el);

  // Récit : 01 → 02 → 03 en boucle, tant qu'il est à l'écran
  const recit = $('[data-fx-recit]');
  if (recit) {
    const etapes = $$('.fx-etape', recit), lignes = $$('.fx-fiche li', recit), points = $$('.fx-points i', recit);
    let e = 0, t = 0;
    const montre = n => { e = n; recit.dataset.e = n; recit.classList.toggle('fx-joue', n === 0);
      etapes.forEach((x, i) => x.classList.toggle('on', i === n)); points.forEach((x, i) => x.classList.toggle('on', i === n));
      lignes.forEach(li => li.classList.toggle('on', +li.dataset.l <= n)); };
    montre(0);
    const suite = () => { montre((e + 1) % 3); t = setTimeout(suite, e === 2 ? 6000 : 4200); };
    points.forEach((pt, i) => { pt.style.cursor = 'pointer'; pt.addEventListener('click', () => { clearTimeout(t); montre(i); t = setTimeout(suite, 6000); }); });
    vu(recit, v => { clearTimeout(t); recit.classList.toggle('fx-joue', v && e === 0); if (v) t = setTimeout(suite, 4200); });
  }

  // Le même grain : il tourne seul, les trois prix s'affichent l'un après l'autre
  const grain = $('[data-fx-grain]');
  if (grain) {
    const tg = grain.querySelector('.fx-tourne'), pts = $$('.fx-pt', grain);
    let raf = 0, t0 = 0, f0 = -1, tp = 0, k = 0;
    const tour = n => { const f = Math.floor((n - t0) / 70) % 36; if (f !== f0) { f0 = f; tg.style.backgroundPosition = `${(f % 6) * 20}% ${Math.floor(f / 6) * 20}%`; } raf = requestAnimationFrame(tour); };
    const prix = () => { pts.forEach((x, i) => x.classList.toggle('on', i < k)); k = k >= 3 ? 0 : k + 1; tp = setTimeout(prix, k === 0 ? 4000 : 1400); };
    vu(grain, () => grain.classList.add('fx-charge'), '600px');
    vu(grain, v => { cancelAnimationFrame(raf); clearTimeout(tp); if (v) { t0 = performance.now(); raf = requestAnimationFrame(tour); k = 1; prix(); } });
  }

  // Bandeau : contenu doublé pour une boucle sans à-coup
  $$('[data-fx-defile] .fx-ligne').forEach(l => { l.innerHTML += l.innerHTML; });
})();
