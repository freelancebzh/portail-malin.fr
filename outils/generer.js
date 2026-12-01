/* ============================================================
   Générateur des pages publiques — Portail Malin (aucune dépendance, Node seul)

   Pourquoi : Google et surtout les robots des IA (ChatGPT, Claude, Perplexity…) ne lancent
   pas toujours le JavaScript. Cet outil recopie donc DANS le HTML ce que common.js affiche :
   en-tête, pied de page, cartes « Voir aussi », note de source, tableaux de barèmes, montants,
   balises de partage (Open Graph) et données structurées (JSON-LD). Il écrit aussi sitemap.xml
   et llms.txt. La source unique reste assets/js/common.js : on ne tape jamais un montant à la main.

   Usage :  npm run build     (= node outils/generer.js)            → met à jour les fichiers
            npm run verifier  (= node outils/generer.js --verifier) → contrôle seulement
   ============================================================ */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const RACINE = path.join(__dirname, '..');
const VERIFIER = process.argv.includes('--verifier');
const lire = f => fs.readFileSync(path.join(RACINE, f), 'utf8');

/* ── Charge common.js comme dans un navigateur, sans navigateur ── */
function chargerASC() {
  const factice = { addEventListener() {}, getElementById: () => null, querySelectorAll: () => [] };
  const ctx = { window: factice, document: factice, console };
  vm.createContext(ctx);
  vm.runInContext(lire('assets/js/common.js') + '\n;this.ASC = ASC;', ctx, { filename: 'common.js' });
  return ctx.ASC;
}
const ASC = chargerASC();
const { SITE, PUBLIC_PAGES, PAGES_LEGALES, RANGES, BAREMES, CONSTANTES, fmt2 } = ASC;

const dateIso = ASC.DERNIERE_MAJ.split('/').reverse().join('-'); // 01/12/2026 → 2026-12-01
const urlDe = file => (file === 'index.html' ? SITE.url : SITE.url + file);
const PAGES = [...PUBLIC_PAGES, ...PAGES_LEGALES.map(p => ({ ...p, id: null, legale: true }))];

const texteSeul = html => html.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const attr = s => s.replace(/"/g, '&quot;');

/* ── Zones communes : <div id="asc-header"><!--gen-->…<!--/gen--></div> ── */
function remplirZones(html, page) {
  const zones = {
    'asc-header': ASC.publicHeaderHtml(page.id),
    'asc-footer': ASC.footerHtml(),
    'asc-source': ASC.sourceNoteHtml(),
    publicCards: ASC.publicCardsHtml(page.id),
  };
  return html.replace(/(<div [^>]*id="(asc-header|asc-footer|asc-source|publicCards)"[^>]*>)(?:<!--gen-->[\s\S]*?<!--\/gen-->)?(<\/div>)/g,
    (m, ouv, id, ferm) => `${ouv}<!--gen-->${zones[id]}<!--/gen-->${ferm}`);
}

/* ── Tableaux <div class="bareme-wrap" data-bareme=… data-unit=… data-cols=…> ── */
function remplirBaremes(html) {
  return html.replace(/(<div class="bareme-wrap"([^>]*data-bareme=[^>]*)>)[\s\S]*?(<\/div>)/g, (m, ouv, attrs, ferm) => {
    const a = nom => (attrs.match(new RegExp(`data-${nom}="([^"]*)"`)) || [])[1];
    return ouv + ASC.baremeTableHtml(a('bareme'), a('unit'), a('cols')) + ferm;
  });
}

/* ── Montants <span data-c="CONSTANTES.sport">…</span> ── */
function remplirConstantes(html, fichier) {
  return html.replace(/(<span data-c="([^"]+)"( data-raw)?>)[^<]*(<\/span>)/g, (m, ouv, expr, brut, ferm) => {
    const t = ASC.constanteTexte(expr, !!brut);
    if (t === null) throw new Error(`${fichier} : data-c="${expr}" introuvable dans common.js`);
    return ouv + t + ferm;
  });
}

/* ── <head> : balises de partage + JSON-LD entre <!--gen:head--> et <!--/gen:head--> ── */
function blocHead(html, page) {
  const titre = (html.match(/<title>([^<]*)<\/title>/) || [])[1].trim();
  const description = (html.match(/<meta name="description" content="([^"]*)"/) || [])[1];
  const url = urlDe(page.file);

  const faq = [...html.matchAll(/<div class="faq-item">\s*<h3>([\s\S]*?)<\/h3>\s*([\s\S]*?)<\/div>/g)]
    .map(([, q, r]) => ({ '@type': 'Question', name: texteSeul(q), acceptedAnswer: { '@type': 'Answer', text: texteSeul(r) } }));

  const graphe = [
    { '@type': 'WebSite', '@id': SITE.url + '#site', url: SITE.url, name: SITE.nom, inLanguage: 'fr-FR',
      description: 'Simulateur non officiel et bénévole des aides ASC du CSE Central La Poste (sans lien avec La Poste ni le CSE).' },
    Object.assign({ '@type': faq.length ? 'FAQPage' : 'WebPage', '@id': url + '#page', url, name: titre, description,
      inLanguage: 'fr-FR', dateModified: dateIso, isPartOf: { '@id': SITE.url + '#site' } },
      page.file !== 'index.html' ? { breadcrumb: { '@id': url + '#ariane' } } : {},
      faq.length ? { mainEntity: faq } : {}),
  ];
  if (page.file !== 'index.html') {
    graphe.push({ '@type': 'BreadcrumbList', '@id': url + '#ariane', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Accueil', item: SITE.url },
      { '@type': 'ListItem', position: 2, name: page.label, item: url },
    ] });
  } else {
    graphe.push({ '@type': 'WebApplication', name: SITE.nom, url: SITE.url, applicationCategory: 'FinanceApplication',
      operatingSystem: 'Web', inLanguage: 'fr-FR', isAccessibleForFree: true, description,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' } });
  }
  const jsonLd = JSON.stringify({ '@context': 'https://schema.org', '@graph': graphe }, null, 1).replace(/</g, '\\u003c');

  return [
    '<!--gen:head-->',
    '<meta property="og:type" content="website">',
    `<meta property="og:site_name" content="${SITE.nom}">`,
    '<meta property="og:locale" content="fr_FR">',
    `<meta property="og:title" content="${attr(titre)}">`,
    `<meta property="og:description" content="${description}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:image" content="${SITE.url}assets/images/agent-900.jpg">`,
    '<meta property="og:image:width" content="900">',
    '<meta property="og:image:height" content="453">',
    '<meta property="og:image:alt" content="Illustration générée par IA : une conseillère au guichet">',
    '<meta name="twitter:card" content="summary_large_image">',
    '<script type="application/ld+json">',
    jsonLd,
    '</script>',
    '<!--/gen:head-->',
  ].join('\n');
}
function remplirHead(html, page) {
  html = html.replace(/\n<meta (property="og:|name="twitter:)[^>]*>/g, ''); // anciennes balises écrites à la main
  const bloc = blocHead(html, page);
  return /<!--gen:head-->/.test(html)
    ? html.replace(/<!--gen:head-->[\s\S]*?<!--\/gen:head-->/, () => bloc)
    : html.replace('</head>', () => bloc + '\n</head>');
}

function genererPage(page) {
  let html = lire(page.file).replace(/\r\n/g, '\n');
  if (!page.legale || /id="asc-header"/.test(html)) html = remplirZones(html, page);
  html = remplirConstantes(remplirBaremes(html), page.file);
  return remplirHead(html, page);
}

/* ── sitemap.xml ── */
function genererSitemap() {
  const ligne = p => {
    const prio = p.file === 'index.html' ? '1.0' : p.legale ? '0.3' : '0.8';
    return `  <url>\n    <loc>${urlDe(p.file)}</loc>\n    <lastmod>${dateIso}</lastmod>\n    <changefreq>${p.legale ? 'yearly' : 'monthly'}</changefreq>\n    <priority>${prio}</priority>\n  </url>`;
  };
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${PAGES.map(ligne).join('\n')}\n</urlset>\n`;
}

/* ── llms.txt : résumé du site et chiffres clés pour les IA ── */
function genererLlms() {
  const B = BAREMES, C = CONSTANTES, T10 = B.cesuTitre.length - 1;
  const de = (serie, f) => `de ${f(serie[0])} (T1) à ${f(serie[T10])} (T10)`;
  const pct = v => v + ' %';
  return `# ${SITE.nom} — simulateur NON OFFICIEL des aides ASC 2026 du CSE Central La Poste

> Outil gratuit et bénévole, créé par un postier, sans lien avec La Poste ni le CSE Central La Poste. Il présente et estime les aides des Activités Sociales et Culturelles (ASC) 2026 selon le quotient familial (tranches T1 à T10). Les montants sont des estimations indicatives reprises de la brochure ASC 2026, sans valeur contractuelle : seuls les services du CSE Central La Poste font foi.

Quotient familial = revenu fiscal de référence ÷ nombre de parts (avis d'imposition), avec +0,5 part par situation : bénéficiaire de l'obligation d'emploi (BOE), parent isolé, aidant familial. Il détermine la tranche, de T1 (revenus les plus modestes, aides les plus élevées) à T10. Aucune donnée saisie n'est envoyée à un serveur. Dernière mise à jour : ${ASC.DERNIERE_MAJ}.

## Chiffres clés 2026 (estimations non officielles)

- Tranches de quotient familial : ${RANGES.map((r, i) => `T${i + 1} ${r}`).join(' ; ')}.
- Dotation CESU : ${C.cesuDotation} titres CESU par an ; aide du CSE par titre ${de(B.cesuTitre, fmt2)}.
- Chèques-Vacances : abondement ${de(B.cvPct, pct)} de l'épargne (prise en compte jusqu'à ${fmt2(C.cvPlafondEpargne)}), plafonné ${de(B.cvMax, fmt2)}.
- Vacances timbrées : prise en charge ${de(B.vtPct, pct)} de la facture, plafonnée ${de(B.vtMax, fmt2)}.
- Allocation de rentrée (tranches T1 et T2 uniquement) : ${fmt2(C.allocRentree.primaire)} en primaire, ${fmt2(C.allocRentree.college)} au collège, ${fmt2(C.allocRentree.lycee)} au lycée, par enfant.
- Allocation scolarité étudiante (T1 et T2 uniquement) : ${fmt2(C.allocEtudiant[0])} en T1, ${fmt2(C.allocEtudiant[1])} en T2, par étudiant.
- Aide aux activités sportives et culturelles : ${fmt2(C.sport)} par enfant (jusqu'à 25 ans s'il est rattaché au foyer fiscal).
- Colonies de vacances agréées : prise en charge ${de(B.coloPct, pct)} du coût, dans la limite de ${fmt2(C.coloPlafondEnfant)} par enfant.
- Aide périscolaire (option 1, enfants de 0 à 11 ans) : ${de(B.periscoPct, pct)} de la facture, sur 11 mois.

## Pages d'information

${PUBLIC_PAGES.map(p => `- [${p.file === 'index.html' ? 'Accueil et présentation du simulateur' : p.label}](${urlDe(p.file)})${p.desc ? ': ' + p.desc : ': fonctionnement, questions fréquentes'}`).join('\n')}

## Optional

${PAGES_LEGALES.map(p => `- [${p.label}](${urlDe(p.file)})`).join('\n')}
`;
}

/* ── Contrôles de base sur toutes les pages HTML de la racine ── */
function controler(fichiers) {
  const erreurs = [];
  for (const f of fs.readdirSync(RACINE).filter(n => n.endsWith('.html'))) {
    const html = fichiers[f] || lire(f);
    for (const [, cible] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      if (/^(https?:|mailto:|#|data:|\$\{)/.test(cible)) continue;
      const local = decodeURI(cible.split(/[?#]/)[0]);
      if (local && !fs.existsSync(path.join(RACINE, local))) erreurs.push(`${f} : lien cassé « ${cible} »`);
    }
  }
  for (const p of PAGES) {
    const html = fichiers[p.file];
    if (!/<title>[^<]+<\/title>/.test(html)) erreurs.push(`${p.file} : <title> manquant`);
    if (!/<meta name="description"/.test(html)) erreurs.push(`${p.file} : description manquante`);
    if (!html.includes(`<link rel="canonical" href="${urlDe(p.file)}">`)) erreurs.push(`${p.file} : canonical absent ou différent de ${urlDe(p.file)}`);
    if ((html.match(/<h1[\s>]/g) || []).length !== 1) erreurs.push(`${p.file} : il faut exactement un <h1>`);
  }
  return erreurs;
}

/* ── Exécution ── */
const sorties = {};
for (const p of PAGES) sorties[p.file] = genererPage(p);
sorties['sitemap.xml'] = genererSitemap();
sorties['llms.txt'] = genererLlms();

const erreurs = controler(sorties);
const perimes = Object.keys(sorties).filter(f => !fs.existsSync(path.join(RACINE, f)) || lire(f).replace(/\r\n/g, '\n') !== sorties[f]);

if (VERIFIER) {
  perimes.forEach(f => erreurs.push(`${f} : pas à jour, lancer « npm run build »`));
  if (erreurs.length) { console.error('✗ Vérification échouée :\n- ' + erreurs.join('\n- ')); process.exit(1); }
  console.log(`✓ Vérification OK (${Object.keys(sorties).length} fichiers générés à jour, liens et balises corrects).`);
} else {
  perimes.forEach(f => fs.writeFileSync(path.join(RACINE, f), sorties[f]));
  console.log(perimes.length ? '✓ Mis à jour : ' + perimes.join(', ') : '✓ Rien à mettre à jour.');
  if (erreurs.length) { console.error('⚠ À corriger :\n- ' + erreurs.join('\n- ')); process.exit(1); }
}
