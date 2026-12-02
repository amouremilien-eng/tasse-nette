// Tasse Nette · effets de l'accueil : récit au défilement, grains en relief, terminal de paiement,
// bandeau glissant, grain qui tourne et fiches d'origine. Coupé si « réduire les animations ».
(() => {
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const borne = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const eur = x => x.toFixed(2).replace('.', ',') + ' €';

  // Fiches d'origine : marchent aussi sans animations.
  const O = {
    ethiopie: { nom: 'Éthiopie', type: 'Arabica lavé · Yirgacheffe', desc: "Un café clair et parfumé, très demandé en filtre. Plus cher au kilo : à réserver aux boissons où il se goûte.", notes: ['Jasmin', 'Bergamote', 'Pêche'], alt: '1 800 – 2 200 m', var: 'Heirloom', kilo: 34, fourchette: '28 à 40 €' },
    bresil: { nom: 'Brésil', type: 'Arabica nature · Cerrado', desc: "La base de nombreux mélanges espresso : rond, peu acide, régulier d'une récolte à l'autre, et l'un des moins chers.", notes: ['Chocolat', 'Noisette', 'Caramel'], alt: '800 – 1 300 m', var: 'Bourbon, Catuaí', kilo: 18, fourchette: '15 à 22 €' },
    colombie: { nom: 'Colombie', type: 'Arabica lavé · Huila', desc: "Équilibré et sucré, il passe aussi bien en espresso qu'avec du lait. Un bon compromis entre prix et tasse.", notes: ['Caramel', 'Fruits rouges', 'Cacao'], alt: '1 200 – 2 000 m', var: 'Caturra, Castillo', kilo: 24, fourchette: '20 à 28 €' },
    inde: { nom: 'Inde', type: 'Robusta lavé · Karnataka', desc: "Corsé, avec une belle crème : souvent ajouté en petite part dans un mélange pour donner du corps à moindre coût.", notes: ['Épices', 'Cacao amer', 'Boisé'], alt: '500 – 1 000 m', var: 'Robusta (Kaapi Royale)', kilo: 16, fourchette: '13 à 20 €' }
  };
  const boite = document.getElementById('fx-boite');
  if (boite) {
    const g = id => document.getElementById(id);
    $$('[data-fx-origines] button').forEach(b => b.addEventListener('click', () => {
      const o = O[b.dataset.o]; if (!o) return;
      const dose = o.kilo * 18 / 1000, ht = 2 / 1.1;
      g('fx-b-img').src = b.querySelector('img').src; g('fx-b-nom').textContent = o.nom; g('fx-b-type').textContent = o.type; g('fx-b-desc').textContent = o.desc;
      g('fx-b-notes').innerHTML = o.notes.map(n => `<span>${n}</span>`).join('');
      g('fx-b-dl').innerHTML = `<div><dt>Altitude</dt><dd>${o.alt}</dd></div><div><dt>Variétés</dt><dd>${o.var}</dd></div><div><dt>Prix torréfié</dt><dd>${o.fourchette} le kilo HT</dd></div><div><dt>Tasses au kilo</dt><dd>55 doses de 18 g</dd></div>`;
      g('fx-b-calc').innerHTML = `<div><b>${eur(dose)}</b><span>café par tasse</span></div><div><b>${eur(ht - dose)}</b><span>marge HT sur un espresso à 2 €</span></div><div><b>${o.kilo} €</b><span>au kilo, prix retenu</span></div>`;
      if (boite.showModal) boite.showModal(); else boite.setAttribute('open', '');
      window.tnEvent && tnEvent('origine_vue', { origine: b.dataset.o });
    }));
    const ferme = () => boite.close ? boite.close() : boite.removeAttribute('open');
    boite.querySelector('.ferme').addEventListener('click', ferme);
    boite.addEventListener('click', e => { if (e.target === boite) ferme(); });
  }

  if (calme) return;
  document.documentElement.classList.add('fx-on');

  // Titres qui sortent du flou à l'arrivée
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('fx-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  $$('section.s h2, .fx-grain-t h2, .final h2').forEach(h => { h.classList.add('fx-net'); io.observe(h); });

  // Le terminal : une carte touche, la vente arrive dans le tableau de bord
  const tpe = document.querySelector('[data-fx-tpe]');
  if (tpe) {
    const nb = document.querySelector('#tdb .tdb-k div:nth-child(2) b'), mg = document.querySelector('#tdb .tdb-k div:nth-child(1) b'), auj = document.querySelector('#tdb .tdb-barres i:last-child');
    let n = 168, m = 412, h = 80, actif = false, minuteur = 0;
    const cycle = () => {
      tpe.classList.remove('paye'); tpe.classList.add('touche');
      setTimeout(() => { tpe.classList.add('paye'); tpe.classList.remove('touche');
        setTimeout(() => { n++; m += 3; h = Math.min(98, h + 3);
          nb.textContent = n; mg.textContent = m + ' €'; auj.style.height = h + '%';
          [nb, mg].forEach(x => { x.classList.remove('fx-pouls'); void x.offsetWidth; x.classList.add('fx-pouls'); });
        }, 450);
      }, 900);
      setTimeout(() => tpe.classList.remove('paye'), 2600);
      if (actif) minuteur = setTimeout(cycle, 4200);
    };
    new IntersectionObserver(([e]) => { actif = e.isIntersecting; clearTimeout(minuteur); if (actif) minuteur = setTimeout(cycle, 600); }, { threshold: .4 }).observe(tpe.parentElement);
  }

  // Cartes des outils : inclinaison douce sous la souris
  if (matchMedia('(hover:hover)').matches) $$('.cards a').forEach(a => {
    a.addEventListener('mousemove', e => { const r = a.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      a.style.transform = `perspective(700px) rotateY(${(x * 7).toFixed(2)}deg) rotateX(${(-y * 7).toFixed(2)}deg) translateY(-4px)`; });
    a.addEventListener('mouseleave', () => { a.style.transform = ''; });
  });

  // Tout ce qui suit le défilement, calculé une fois par image
  const recit = document.querySelector('[data-fx-recit]'), grain = document.querySelector('[data-fx-grain]'), defile = document.querySelector('[data-fx-defile]');
  const tasse = recit && recit.querySelector('.fx-tasse'), etapes = recit ? $$('.fx-etape', recit) : [], lignes = recit ? $$('.fx-fiche li', recit) : [], points = recit ? $$('.fx-points i', recit) : [];
  const tourne = grain && grain.querySelector('.fx-tourne'), prix = grain ? $$('.fx-prix', grain) : [], note = grain && grain.querySelector('.fx-grain-n');
  const grains = $$('[data-fx-grains] .fx-g');
  const avance = el => { const r = el.getBoundingClientRect(); return borne(-r.top / (r.height - innerHeight)); };
  const visible = el => { const r = el.getBoundingClientRect(); return r.bottom > -100 && r.top < innerHeight + 100; };
  let etapeCourante = 0, tic = 0;
  const maj = () => {
    tic = 0;
    if (recit && visible(recit)) {
      const p = avance(recit), e = p < .34 ? 0 : p < .67 ? 1 : 2;
      // la tasse arrive du flou, se pose et tourne doucement
      const net = borne(p / .75);
      tasse.style.setProperty('--s', (1.55 - net * .6).toFixed(3));
      tasse.style.setProperty('--fb', ((1 - net) * 9).toFixed(1) + 'px');
      tasse.style.setProperty('--fo', (.35 + net * .45).toFixed(2));
      tasse.style.setProperty('--rot', (p * 40).toFixed(1) + 'deg');
      if (e !== etapeCourante) { etapeCourante = e; etapes.forEach((x, i) => x.classList.toggle('on', i === e)); points.forEach((x, i) => x.classList.toggle('on', i === e)); }
      lignes.forEach(li => li.classList.toggle('on', +li.dataset.l <= e));
    }
    if (grain && visible(grain)) {
      const p = avance(grain), f = Math.min(39, Math.floor(p * 1.4 * 40) % 40);
      tourne.style.backgroundPosition = (f / 39 * 100).toFixed(3) + '% 0';
      tourne.style.setProperty('--gs', (.8 + borne(p * 2) * .25).toFixed(3));
      prix.forEach((x, i) => x.classList.toggle('on', p > .15 + i * .2));
      note.classList.toggle('on', p > .72);
    }
    if (defile && visible(defile)) {
      const r = defile.getBoundingClientRect(), k = (innerHeight - r.top) / (innerHeight + r.height);
      $$('.fx-ligne', defile).forEach(l => l.style.setProperty('--dx', ((+l.dataset.v > 0 ? -.45 : -.05) + k * .4 * l.dataset.v) * l.scrollWidth * .5 + 'px'));
    }
    grains.forEach(g => { const box = g.parentElement.getBoundingClientRect(); if (box.bottom < -200 || box.top > innerHeight + 200) return;
      g.style.setProperty('--ty', (-(box.top + box.height / 2 - innerHeight / 2) * (+g.dataset.p || .2)).toFixed(1) + 'px'); });
  };
  addEventListener('scroll', () => { if (!tic) tic = requestAnimationFrame(maj); }, { passive: true });
  addEventListener('resize', () => { if (!tic) tic = requestAnimationFrame(maj); });
  maj();
})();
