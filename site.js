{
  const $ = (id) => document.getElementById(id);
  // Résultats du moteur Kredilys, dossier fictif AGRO-DELTA : [favorable, note, échéance, couverture, couverture si ventes -10 %]
  const GRILLE = {"300":{"24":[1,80,13893187,1.2411,0.9023],"36":[1,84,9725910,1.5977,1.1616],"48":[1,87,7648877,1.8647,1.3558],"60":[1,88,6407918,2.0716,1.5062],"72":[1,88,5584972,2.2362,1.6259]},"450":{"24":[0,71,20839781,0.9044,0.6575],"36":[1,79,14588864,1.1962,0.8697],"48":[1,82,11473315,1.4255,1.0364],"60":[1,84,9611877,1.6098,1.1705],"72":[1,86,8377458,1.7609,1.2803]},"750":{"24":[0,69,34732969,0.5863,0.4262],"36":[0,69,24314774,0.7961,0.5788],"48":[0,71,19122192,0.969,0.7045],"60":[0,75,16019796,1.1134,0.8096],"72":[1,77,13962430,1.2356,0.8984]}};
  const nb = (x) => x.toFixed(2).replace('.', ',');
  const MAX = 2.4;
  const barre = (id, v, min) => { $(id).style.width = Math.min(100, v / MAX * 100) + '%'; $(id).className = +v.toFixed(2) >= min ? 'ok' : 'ko'; };
  const montre = () => {
    const v = (n) => document.querySelector(`input[name=${n}]:checked`).value;
    const [ok, note, ech, c, s] = GRILLE[v('m')][v('n')];
    $('resultat').dataset.avis = ok ? 'oui' : 'non';
    $('r-note').textContent = note;
    $('r-avis').textContent = ok ? 'Avis favorable' : 'Avis défavorable';
    $('r-ech').textContent = ech.toLocaleString('fr-FR').replace(/\u202f/g, '\u00a0') + ' FCFA';
    $('r-c').textContent = nb(c); $('r-s').textContent = nb(s);
    barre('b-c', c, 1.2); barre('b-s', s, 1);
    $('r-l').textContent = (c < 1 ? "Les flux disponibles ne couvrent pas les échéances. Ce motif bloque le dossier, même si la note dépasse 60."
      : !ok ? "Les flux couvrent à peine les échéances. La capacité de remboursement est jugée insuffisante, même si la note dépasse 60."
      : s < 1 ? "Le remboursement tient, mais une baisse des ventes de 10 % suffirait pour que les flux ne couvrent plus les échéances. Allonger la durée ou réduire le montant donne de l'air."
      : s < 1.195 ? 'Le remboursement tient, même en cas de baisse des ventes, mais avec peu de marge.'
      : 'Le remboursement reste confortable, même si les ventes baissent de 10 %.').replace(/'/g, '’');
  };
  document.querySelectorAll('.essai input').forEach((i) => i.addEventListener('change', montre));
  $('essaie').addEventListener('click', () => { $('m750').checked = $('n60').checked = true; montre(); });
  montre();

  // Parcours : sur ordinateur, l'écran fixe suit l'étape visible
  const etapes = [...document.querySelectorAll('#gestes li')], cadre = $('cadre');
  const large = matchMedia('(min-width:1001px)').matches;
  if (!large) $('autres').open = false;
  const vues = !large ? [] : etapes.map((li) => { const im = li.querySelector('img').cloneNode(); im.alt = ''; cadre.append(im); return im; });
  const active = (k) => { etapes.forEach((e, i) => e.classList.toggle('la', i === k)); vues.forEach((e, i) => e.classList.toggle('la', i === k)); };
  active(0);
  const suivi = new IntersectionObserver((l) => l.forEach((x) => x.isIntersecting && active(etapes.indexOf(x.target))), { rootMargin: '-45% 0px -45% 0px' });
  etapes.forEach((e) => suivi.observe(e));

  // Barème : [critère, points possibles, points du dossier fictif]
  $('cent').innerHTML = [['Capacité de remboursement', 25, 25], ['Structure financière', 20, 14.1], ['Rentabilité', 15, 14.5], ['Liquidité', 10, 5.2], ['Tendance', 10, 10], ['Relation bancaire', 10, 9.3], ['Secteur et marché', 10, 9.4]]
    .map(([n, p, o]) => `<li style="--p:${p};--o:${o / p * 100}%"><b>${p}</b><span>${n}</span></li>`).join('');

  // En-tête : transparent sur la photo, plein ensuite. Apparition douce des blocs.
  const tete = document.querySelector('.tete'), defile = () => tete.classList.toggle('plein', scrollY > 40);
  addEventListener('scroll', defile, { passive: true }); defile();
  if (!matchMedia('(prefers-reduced-motion:reduce)').matches) {
    const vient = new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting) { x.target.classList.add('venu'); vient.unobserve(x.target); } }), { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.vue,.dossier,.duo article,.publics li,.lettre,.tels li').forEach((e) => { if (e.getBoundingClientRect().top > innerHeight) { e.classList.add('vient'); vient.observe(e); } });
  }

  // Menu et bouton bas, sur téléphone
  const menu = $('menu');
  $('ouvre').addEventListener('click', () => menu.showModal());
  menu.addEventListener('click', (e) => { if (e.target === menu || e.target.closest('a,button')) menu.close(); });
  const caches = new Set(), masque = new IntersectionObserver((l) => { l.forEach((x) => caches[x.isIntersecting ? 'add' : 'delete'](x.target)); $('pouce').classList.toggle('la', !caches.size); });
  ['haut', 'essai', 'contact'].forEach((i) => masque.observe($(i)));

  const R = REGLAGES, chiffres = (t) => t.replace(/\D/g, '');
  const wa = R.whatsapp && 'https://wa.me/' + chiffres(R.whatsapp) + '?text=' + encodeURIComponent('Bonjour, je souhaite tester Kredilys.');
  const bouton = (href, t) => { const a = document.createElement('a'); a.className = 'bouton blanc'; a.href = href; a.textContent = t; $('actions-c').append(a); };
  if (wa) { bouton(wa, 'Écrire sur WhatsApp'); $('pouce').href = wa; }
  if (R.email) bouton('mailto:' + R.email, 'Écrire un e-mail');
  if (R.outil) { bouton(R.outil, 'Ouvrir la version de test'); const h = document.querySelector('[data-outil]'); h.href = R.outil; h.textContent = "Ouvrir l'outil de test"; }
  const meme = R.telephone && R.telephone === R.whatsapp;
  const champs = [['Contact', R.contact], ['E-mail', R.email], [meme ? 'Téléphone et WhatsApp' : 'Téléphone', R.telephone], ['WhatsApp', meme ? '' : R.whatsapp], ['Horaires', R.horaires]].filter((c) => c[1]);
  const lignes = (ou, liste) => liste.forEach(([nom, val]) => {
    const div = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = nom; dd.textContent = val || 'À compléter'; if (!val) dd.className = 'vide';
    div.append(dt, dd); $(ou).append(div);
  });
  lignes('coordonnees', champs.length ? champs : [['Contact', '']]);
  lignes('legal', Object.entries(R.legal).filter((c) => c[1]));
}
