/* ============================================================
   Simulateur NON OFFICIEL des aides de La Poste
   Moteur partagé : profil, tranches QF, barèmes, utilitaires.
   Outil bénévole non officiel — estimations indicatives.
   ============================================================ */

const ASC = (() => {

  const PROFILE_KEY = 'asc2026_profile';
  const BILAN_KEY = 'asc_bilan_v1';
  const DERNIERE_MAJ = '01/12/2026'; // à mettre à jour à chaque modification visible
  const SITE = { nom: 'Portail Malin', url: 'https://portail-malin.fr/' };

  /* ── Barème des tranches de quotient familial ─────────────── */
  const TMAX = [7900, 10100, 12000, 13900, 15500, 17600, 19700, 22500, 27400, Infinity];
  const RANGES = [
    '≤ 7 900 €', '7 901 – 10 100 €', '10 101 – 12 000 €', '12 001 – 13 900 €', '13 901 – 15 500 €',
    '15 501 – 17 600 €', '17 601 – 19 700 €', '19 701 – 22 500 €', '22 501 – 27 400 €', '> 27 400 €'
  ];

  /* ── Barèmes par domaine (repris du simulateur ASC 2026) ──── */
  const BAREMES = {
    garde04: [1092, 1008, 924, 840, 756, 672, 588, 546, 504, 420],
    garde411: [715, 660, 605, 550, 495, 440, 385, 357, 330, 275],
    periscoPct: [45, 43, 41, 39, 37, 35, 33, 31, 29, 27],
    cvPct: [50, 45, 41, 38, 35, 32, 29, 26, 23, 20],
    cvMax: [600, 540, 492, 456, 420, 384, 348, 312, 276, 240],
    vtPct: [55, 50, 50, 45, 45, 40, 40, 35, 35, 30],
    vtMax: [650, 600, 600, 500, 500, 400, 400, 300, 300, 200],
    coloPct: [85, 78, 75, 71, 69, 67, 65, 63, 61, 59],
    sejourDay: [9, 8.8, 8.6, 8.4, 7.8, 7.5, 7, 5, 3.5, 3.3],
    cesuVQ: [650, 600, 550, 500, 450, 400, 350, 325, 300, 250],
    cesuTitre: [13, 12, 11, 10, 9, 8, 7, 6.5, 6, 5],
    ada: [20, 14.5, 13, 11, 9.5, 9, 8, 6.5, 5.5, 5],
    apf: [23, 16.5, 15, 12.5, 11, 10.5, 9, 7.5, 6.5, 6],
    repit: {
      avecHeberg: [38.5, 35.5, 32.5, 29.5, 26, 23, 20.5, 17.5, 15, 13.5],
      accueilJour: [23.5, 22, 20, 18, 16, 14, 12.5, 10.5, 9.5, 8],
      horsStructure: [15, 14, 12.5, 11.5, 10.5, 10, 9, 7.5, 6.5, 5],
    },
    classeDecJour: [15, 14, 12.5, 11, 10, 9, 8, 7, 6, 5],
    sejourLingJour: [20, 18, 16, 14, 12, 10, 9, 8, 7, 6],
  };

  /* ── Liens : portail CSE Central (demandes = Prestation, commandes = Ventes) ── */
  const PORTAIL = 'https://central-cse-laposte.portailce.com';
  const LINKS = {
    garde04: PORTAIL + '/Prestation/Famille/35',
    garde411: PORTAIL + '/Prestation/Famille/35',
    perisco: PORTAIL + '/Prestation/Famille/28',
    soutienApprentissages: PORTAIL + '/Prestation/Famille/34',
    classedec: PORTAIL + '/Prestation/Famille/30',
    sejourling: PORTAIL + '/Prestation/Famille/31',
    centreLoisirs: PORTAIL + '/Prestation/Famille/33',
    scolarite: PORTAIL + '/Prestation/Famille/38',
    sejours: PORTAIL + '/Prestation/Famille/19',
    colo: PORTAIL + '/Prestation/Famille/39',
    coloAvea: PORTAIL + '/Prestation/Famille/18',
    sejourHandicap: PORTAIL + '/Prestation/Famille/16',
    aideVacancesEnfants: PORTAIL + '/Prestation/Famille/17',
    timbrees: PORTAIL + '/Prestation/Famille/27',
    timbreesDom: PORTAIL + '/Prestation/Famille/20',
    get cheques() { return linkCheques(); },   // CDI/fonctionnaire ou CDD selon le profil
    chequesCdi: PORTAIL + '/Epargnes/Epargnes/119',
    chequesCdd: PORTAIL + '/Ventes/Famille/2',
    cesuvq: PORTAIL + '/Ventes/Famille/3',
    socle: PORTAIL + '/Ventes/Famille/3',
    cesuMajeur: PORTAIL + '/Ventes/Famille/3',
    cesuaid: PORTAIL + '/Ventes/Famille/10',
    cesuBoe: PORTAIL + '/Ventes/Famille/11',
    cesuOpt2: PORTAIL + '/Ventes/Famille/12',
    sport: PORTAIL + '/Article/Article/96',
    infoGardePerisco: PORTAIL + '/Article/Article/94',
    infoJeunesEtudiants: PORTAIL + '/Article/Article/96',
    infoVacancesEnfants: PORTAIL + '/Article/Liste/136',
    domicile: 'https://cse-laposte.fr/prestations/aide-domicile',
    repit: 'https://cse-laposte.fr/prestations/repit-aidants',
    lbpBanque: 'https://www.labanquepostale.fr/particulier/offres-collaborateur.html',
    lbpAssurance: 'https://www.labanquepostale.fr/particulier/assurances.html',
    lbpPret: 'https://www.labanquepostale.fr/particulier/credits.html',
    mobile: 'https://www.lapostemobile.fr/',
    viaPoste: 'https://viaposte.fr',
    vehiposte: 'https://www.lesoccasionsvehiposte.fr/Secure/Login.aspx?ReturnUrl=%2fDefault.aspx',
    cse: 'https://cse-laposte.fr',
    pegPerco: 'https://cse-laposte.fr/epargne-salariale',
  };

  /* ── Démarches complémentaires par aide : [libellé, clé de LINKS] ──
     Affichées en petits boutons sous « Faire la démarche » (cf. renderAidCards). */
  const LIENS_COMPLEMENTAIRES = {
    perisco: [['Infos garde & périscolaire', 'infoGardePerisco']],
    cesuOpt2: [['Demande d\'aide garde d\'enfants', 'garde04']],
    sejours: [['Infos vacances enfants', 'infoVacancesEnfants']],
    colo: [
      ['Colonies AVEA (non subventionnées)', 'coloAvea'],
      ['Centres spécialisés handicap', 'sejourHandicap'],
      ['ASSOVAC · SEA Voyage · UCPA', 'aideVacancesEnfants'],
      ['Infos vacances enfants', 'infoVacancesEnfants'],
    ],
    timbrees: [['Vacances timbrées DOM (CSEE DOM)', 'timbreesDom']],
    cesuaid: [['Commande CESU BOE', 'cesuBoe']],
  };

  /* ── Constantes métier (plafonds, forfaits, taux) ──────────── */
  const CONSTANTES = {
    sport: 60,                                 // aide sport/culture par enfant (€)
    allocEtudiant: [955, 870],                 // T1, T2 (€ par étudiant)
    allocRentree: { primaire: 70, college: 145, lycee: 175 },
    cesuDotation: 50,                          // titres CESU offerts à tous
    cesuValeurTitre: 15,                       // valeur faciale d'un titre (€)
    cesuOpt2: { n04: 84, n411: 55 },           // titres/enfant (option 2 parentalité)
    cesuAidantPlafond: 1830,
    domicileHeuresMax: 15,                     // h/mois prises en compte
    prixHeureRef: 25,                          // prix de l'heure pour les exemples (€)
    creditImpot: 0.5,
    cvPlafondEpargne: 1200,
    coloPlafondEnfant: 1300,
    classeDecMinJours: 3,
    sejourLingMinJours: 7,
    peg: { maxAn: 9200, paliers: [{ jusqua: 400, taux: 0.35 }, { jusqua: 800, taux: 0.25 }, { jusqua: Infinity, taux: 0.15 }] },
    perco: { maxAn: 10533, taux: 0.35 },
    mobile: {
      remisePct: 15,
      forfaits: [
        { label: 'Forfait Standard', prix: 4.99 },
        { label: 'Forfait Intermédiaire', prix: 10.99 },
        { label: 'Forfait Data Max', prix: 19.99 },
      ],
    },
  };

  const PAGES = [
    { id: 'index', file: 'index.html', icon: '👤', label: 'Mon profil' },
    { id: 'parentalite', file: 'parentalite.html', icon: '👨‍👩‍👧', label: 'Enfant(s) - de 18 ans' },
    { id: 'enfant1825', file: 'enfant-18-25.html', icon: '🧑‍🎓', label: 'Enfant(s) 18-25 ans' },
    { id: 'vacances', file: 'vacances-loisirs.html', icon: '', label: '🌴 & 🎉' },
    { id: 'banque', file: 'banque-assurance.html', icon: '🏦', label: 'Banque & assurances' },
    { id: 'pegperco', file: 'avantages-groupe.html', icon: '🎁', label: 'Avantages groupe' },
    { id: 'aidant', file: 'aidant-familial.html', icon: '🫶', label: 'Aidant familial et handicap' },
  ];

  /* ── Formatage ─────────────────────────────────────────────── */
  function num(x) { const n = parseFloat(String(x).replace(',', '.')); return isNaN(n) ? 0 : n; }
  function fmt(n) { return Math.round(n).toLocaleString('fr-FR') + ' €'; }
  function fmt2(n) { return n.toLocaleString('fr-FR', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' €'; }
  function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

  /* ── Tranche QF ────────────────────────────────────────────── */
  function trancheIndex(qf) {
    for (let i = 0; i < TMAX.length; i++) { if (qf <= TMAX[i]) return i; }
    return TMAX.length - 1;
  }

  /* ── Profil (localStorage) ────────────────────────────────── */
  function defaultProfile() {
    return { rfr: '', parts: '1', boe: false, isole: false, aidantPart: false, contrat: 'cdi', anciennete: 'plus3' };
  }
  function loadProfile() {
    try {
      const raw = localStorage.getItem(PROFILE_KEY);
      if (!raw) return null;
      return Object.assign(defaultProfile(), JSON.parse(raw));
    } catch (e) { return null; }
  }
  function saveProfile(p) {
    try { localStorage.setItem(PROFILE_KEY, JSON.stringify(p)); } catch (e) { /* stockage indisponible */ }
  }
  function clearProfile() {
    try { localStorage.removeItem(PROFILE_KEY); } catch (e) {}
  }

  function computeQF(profileOverride) {
    const p = profileOverride || loadProfile();
    if (!p) return { hasQF: false, qf: null, t: null, parts: 0, rfr: 0 };
    const baseParts = num(p.parts);
    const parts = baseParts + 0.5 * ((p.boe ? 1 : 0) + (p.isole ? 1 : 0) + (p.aidantPart ? 1 : 0));
    const rfr = num(p.rfr);
    const hasQF = rfr > 0 && parts > 0;
    const qf = hasQF ? rfr / parts : null;
    const t = hasQF ? trancheIndex(qf) : null;
    return { hasQF, qf, t, parts, rfr };
  }

  /* ── Navigation commune ────────────────────────────────────── */
  function renderHeader(activeId) {
    const headerEl = document.getElementById('asc-header');
    if (!headerEl) return;
    renderDisclaimer();
    const comp = computeQF();
    const pillClass = comp.hasQF ? 'profile-pill' : 'profile-pill empty';
    const pillText = comp.hasQF
      ? 'Tranche T' + (comp.t + 1) + ' · QF ' + Math.round(comp.qf).toLocaleString('fr-FR') + ' €'
      : 'Profil non renseigné';

    const navLinks = PAGES.map(pg => {
      const cls = pg.id === activeId ? 'nav-link active' : 'nav-link';
      return `<a class="${cls}" href="${pg.file}"><span class="ic">${pg.icon}</span>${pg.label}</a>`;
    }).join('');

    headerEl.innerHTML = `
      <header class="site-header" data-noprint>
        <div class="site-header-inner">
		
<div class="logo-badge">
  <img src="assets/images/cadeau-96.jpg" alt="Logo" title="Image générée par IA (Gemini)" width="44" height="44">
</div>

          ${brandHtml('Aides du Groupe · estimation personnalisée NON OFFICIELLE')}
          <a href="index.html" class="${pillClass}"><span class="dot"></span>${pillText}</a>
        </div>
        <nav class="site-nav">${navLinks}</nav>
      </header>`;
  }

  /* Nom du site + sous-titre (en-têtes public et privé) */
  function brandHtml(sousTitre) {
    return `<div>
            <div class="brand-title">${SITE.nom} <span>2026</span></div>
            <div class="brand-sub">${sousTitre}</div>
          </div>`;
  }

  /* Pages de fin de site (pied de page + sitemap) */
  const PAGES_LEGALES = [
    { file: 'methode-sources.html', label: 'Méthode et sources' },
    { file: 'mentions-legales.html', label: 'Mentions légales' },
    { file: 'politique-confidentialite.html', label: 'Confidentialité' },
  ];

  function footerHtml() {
    return `<footer class="site-footer" data-noprint>
      <strong>OUTIL BENEVOLE NON OFFICIEL</strong> réalisé par jeu par un postier lambda — estimations indicatives basées sur la brochure officielle mais sans valeur contractuelle.
      Vos données restent sur votre appareil (aucun envoi à un serveur).
      <br>
      <small>Toutes les images de ce site sont générées par l'IA Gemini (Google).</small>
      <br>
      <small>Dernière mise à jour : ${DERNIERE_MAJ} · ${PAGES_LEGALES.map(p => `<a href="${p.file}">${p.label}</a>`).join(' · ')} · <a href="llms.txt">Ce que lisent les IA (llms.txt)</a></small>
      <br>
      <a href="https://ko-fi.com/portailmalin?lang=fr" target="_blank" rel="noopener" class="kofi-btn">☕ Soutenir ce site</a>
    </footer>`;
  }
  function renderFooter() {
    const el = document.getElementById('asc-footer');
    if (el) el.innerHTML = footerHtml();
  }

  /* ── Bandeau "profil incomplet" ────────────────────────────── */
  function profileBanner(containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;
    const comp = computeQF();
    if (comp.hasQF) { el.innerHTML = ''; return; }
    el.innerHTML = `<div class="banner" data-noprint>
      ⚠️ Renseignez votre revenu fiscal et vos parts sur la page <a href="index.html">👤 Mon profil</a> pour calculer vos montants d'aide(s) théoriques.
    </div>`;
  }

  /* ── Sidebar récapitulatif (QF + total des aides de la page) ─ */
  /* Panneau latéral : carte tranche (jauge T1-T10) + carte total.
     opts (facultatif) : { comp, totalLabel, sub, items: [[libellé, montant], ...] } */
  function renderSidebar(containerId, total, aidCount, opts = {}) {
    const el = document.getElementById(containerId);
    if (!el) return;
    const comp = opts.comp || computeQF();
    const trancheBlock = comp.hasQF
      ? `<div class="tranche-main"><span class="t">T${comp.t + 1}</span><span class="qf">QF ${fmt(comp.qf)}</span></div>
         <div class="range">Tranche : ${RANGES[comp.t]}</div>`
      : `<div class="tranche-main"><span class="t">T–</span></div>
         <div class="range-empty">Renseignez votre revenu fiscal et vos parts pour révéler votre tranche.</div>`;
    const gauge = Array.from({ length: 10 }, (_, i) => `<i class="${comp.hasQF && i <= comp.t ? 'on' : ''}"></i>`).join('');
    const sub = opts.sub || (aidCount > 1 ? aidCount + ' aides mobilisables' : (aidCount === 1 ? '1 aide mobilisable' : 'Aucune aide saisie pour le moment'));
    const items = (opts.items || []).map(([libelle, montant]) => `<li><span>${libelle}</span><b>${fmt(montant)}</b></li>`).join('');

    el.innerHTML = `
      <aside class="aside-sticky" data-noprint>
        <div class="tranche-card">
          <div class="label">Votre quotient familial</div>
          ${trancheBlock}
          <div class="gauge">${gauge}</div>
          <div class="gauge-labels"><span>T1</span><span>T5</span><span>T10</span></div>
        </div>
        <div class="total-card">
          <div class="label">${opts.totalLabel || 'Estimation de cette page'}</div>
          <div class="amount">${fmt(total)}</div>
          <div class="amount-sub">${sub}</div>
          ${items ? `<ul class="mini">${items}</ul>` : ''}
          <p class="disclaimer">Estimation indicative, sans valeur contractuelle. Outil non officiel et bénévole.</p>
          <div class="live"><i></i>Mise à jour en temps réel</div>
        </div>
      </aside>`;
    renderMobileBar(comp, total);
  }

  /* Barre fixe en bas d'écran sur mobile : tranche + total */
  function renderMobileBar(comp, total) {
    let bar = document.getElementById('asc-mbar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'asc-mbar';
      bar.className = 'mbar';
      bar.setAttribute('data-noprint', '');
      document.body.appendChild(bar);
    }
    bar.innerHTML = `<span>Tranche <b>${comp.hasQF ? 'T' + (comp.t + 1) : '—'}</b></span><span><b>${comp.hasQF ? fmt(total) : '—'}</b></span>`;
  }

  /* Potentiel annuel indicatif d'une tranche (accueil / profil) : [[libellé, montant], ...] */
  function potentielIndicatif(t) {
    const B = BAREMES, C = CONSTANTES;
    const list = [
      ['CESU — ' + C.cesuDotation + ' titres', C.cesuDotation * B.cesuTitre[t]],
      ['Chèques-Vacances (plafond)', B.cvMax[t]],
      ['Vacances timbrées (plafond)', B.vtMax[t]],
    ];
    if (t <= 1) list.push(['Allocation scolarité étudiante', C.allocEtudiant[t]]);
    return list;
  }

  /* ── Liens "Faire la démarche" ─────────────────────────────── */
  function bindLinks(root) {
    root.querySelectorAll('[data-link]').forEach(b => b.onclick = () => window.open(b.getAttribute('data-link'), '_blank'));
  }
  function linkCheques() {
    const p = loadProfile();
    return p && p.contrat === 'cdd' ? LINKS.chequesCdd : LINKS.chequesCdi;
  }

  /* ── Liste d'aides : `add` ignore les montants nuls ── */
  function newAids() {
    const list = [];
    return { list, add(kind, label, amount, note) { if (amount > 0) list.push({ kind, label, amount, note }); } };
  }
  function sumAids(aids) { return aids.reduce((s, a) => s + a.amount, 0); }

  /* ── Bilan : chaque page d'aides y enregistre ses montants, bilan.html les relit ── */
  function loadBilan() {
    try { const raw = localStorage.getItem(BILAN_KEY); return raw ? JSON.parse(raw) : {}; } catch (e) { return {}; }
  }
  function saveBilan(section, aids, total) {
    const bilan = loadBilan();
    bilan[section] = { total, aids: aids.map(({ label, amount, note }) => ({ label, amount, note })) };
    try { localStorage.setItem(BILAN_KEY, JSON.stringify(bilan)); } catch (e) { /* stockage indisponible */ }
  }

  /* ── Bloc résultats + sidebar + bilan, commun aux pages d'aides ──
     section : clé du bilan ; emptyMsg : texte si aucune aide saisie. */
  function showResults({ section, comp, aids, explain, emptyMsg }) {
    const el = document.getElementById('resultsCard');
    const total = comp.hasQF ? sumAids(aids) : 0;
    if (!comp.hasQF) renderNoProfile(el);
    else if (!aids.length && emptyMsg) el.innerHTML = `<div class="eyebrow">Estimation — Tranche T${comp.t + 1}</div><p class="page-lead page-lead-flush">${emptyMsg}</p>`;
    else renderAidCards(el, comp, aids, total, explain);
    renderSidebar('sidebar', total, aids.length);
    saveBilan(section, comp.hasQF ? aids : [], total);
  }

  /* ── Carte "Vos aides estimées" commune à toutes les pages ──
     aids : [{ kind, label, amount, note, explain?, link? }]
     explainFn(kind, t) : texte d'exemple si l'aide n'a pas son propre `explain`. */
  function renderAidCards(el, comp, aids, total, explainFn) {
    el.innerHTML = `
      <div class="eyebrow">Vos aides estimées — Tranche T${comp.t + 1}</div>
      <h2 class="page-title page-title-sm">${fmt(total)}</h2>
      <div class="aid-cards">
        ${aids.map(a => `
          <div class="aid-card">
            <span class="aid-label">${a.label}</span>
            <span class="aid-amount">${fmt(a.amount)}</span>
            <span class="aid-note">${a.note}</span>
            ${(a.explain || explainFn) ? `<details><summary>Voir l'exemple</summary><div class="aid-explain">${a.explain || explainFn(a.kind, comp.t)}</div></details>` : ''}
            <button class="aid-link" data-link="${a.link || LINKS[a.kind] || LINKS.cse}">🔗 Faire la démarche →</button>
            ${(LIENS_COMPLEMENTAIRES[a.kind] || []).map(([libelle, cle]) =>
              `<button class="aid-link aid-link-more" data-link="${LINKS[cle]}">${libelle} →</button>`).join('')}
          </div>`).join('')}
      </div>`;
    bindLinks(el);
  }
  function renderNoProfile(el) {
    el.innerHTML = `<div class="eyebrow">Estimation</div><p class="page-lead page-lead-flush">Complétez votre <a href="index.html">profil</a> pour voir vos aides estimées ici.</p>`;
  }

  /* ── Calculateur "La Poste Mobile" commun ──────────────────── */
  function renderMobileCalc(containerId, withLink) {
    const el = document.getElementById(containerId);
    if (!el) return;
    const M = CONSTANTES.mobile;
    el.innerHTML = `
      <div class="mobile-select-box">
        <label for="forfaitBase">Sélectionnez un tarif de forfait mensuel :</label>
        <select id="forfaitBase">
          ${M.forfaits.map(f => `<option value="${f.prix}">${f.label} — ${fmt2(f.prix)} / mois</option>`).join('')}
        </select>
      </div>
      <div class="mobile-result-box">
        <div class="mobile-result-title">📉 Votre tarif réduit estimé :</div>
        <div class="mobile-result" id="mobileResult"></div>
        <div class="mobile-remise" id="mobileRemise"></div>
        ${withLink ? `<p class="mobile-link"><button class="link-out" data-link="${LINKS.mobile}">🔗 Accéder à l'offre →</button></p>` : ''}
      </div>`;
    const select = el.querySelector('#forfaitBase');
    const update = () => {
      const remise = parseFloat(select.value) * M.remisePct / 100;
      el.querySelector('#mobileResult').textContent = (parseFloat(select.value) - remise).toFixed(2).replace('.', ',') + ' € / mois';
      el.querySelector('#mobileRemise').textContent = 'Économie : ' + remise.toFixed(2).replace('.', ',') + ' € / mois';
    };
    select.addEventListener('change', update);
    update();
    bindLinks(el);
  }

  /* ── Pages publiques (indexables, sans connexion) ──────────────
     Source unique pour : menu public, cartes « Voir aussi », sitemap, llms.txt, fil d'Ariane.
     menu : true = affichée dans la barre de navigation. */
  const PUBLIC_PAGES = [
    { id: 'accueil', file: 'index.html', label: 'Accueil', desc: '', menu: true },
    { id: 'qf', file: 'quotient-familial.html', label: 'Quotient familial', desc: 'Calculez votre quotient familial et votre tranche (T1 à T10) sans connexion.', menu: true },
    { id: 'parentalite', file: 'aides-parentalite.html', label: 'Enfants de moins de 18 ans', desc: 'Garde, périscolaire, allocation de rentrée, sport, colonies, classes découverte, séjours linguistiques.', menu: true },
    { id: 'etudiants', file: 'aides-etudiants-18-25.html', label: 'Enfants de 18 à 25 ans', desc: 'Allocation scolarité étudiante, aide au sport et titres CESU pour le soutien scolaire.', menu: true },
    { id: 'vacances', file: 'aides-vacances.html', label: 'Vacances', desc: 'Chèques-Vacances et vacances timbrées : taux et plafonds par tranche.', menu: true },
    { id: 'aidants', file: 'aides-aidants-handicap.html', label: 'Aidants et handicap', desc: 'CESU aidants, aide à domicile (ADA/APF) et aide au répit.', menu: true },
    { id: 'cesu', file: 'cesu-la-poste.html', label: 'CESU', desc: 'Les titres CESU du CSE : dotation de 50 titres, aide par titre selon la tranche, CESU garde et aidants.', menu: true },
    { id: 'scolarite', file: 'allocations-scolarite.html', label: 'Allocations de scolarité', desc: 'Allocation de rentrée (primaire, collège, lycée) et allocation scolarité étudiante en tranches T1 et T2.', menu: false },
  ];

  function publicHeaderHtml(activeId) {
    return `
      <header class="site-header" data-noprint>
        <div class="site-header-inner">
          <div class="logo-badge"><img src="assets/images/cadeau-96.jpg" alt="Logo" title="Image générée par IA (Gemini)" width="44" height="44"></div>
          ${brandHtml('Simulateur NON OFFICIEL des aides ASC La Poste · outil bénévole')}
          <a href="index.html#connexion" class="profile-pill"><span class="dot"></span>Accéder au simulateur</a>
        </div>
        <nav class="site-nav">${PUBLIC_PAGES.filter(p => p.menu).map(p => `<a class="nav-link${p.id === activeId ? ' active' : ''}" href="${p.file}">${p.label}</a>`).join('')}</nav>
      </header>`;
  }

  /* Cartes de présentation des pages publiques (hors accueil et hors page courante) */
  function publicCardsHtml(activeId) {
    return PUBLIC_PAGES.filter(p => p.desc && p.id !== activeId).map(p =>
      `<a class="public-card" href="${p.file}"><h3>${p.label}</h3><p>${p.desc}</p><span>Lire →</span></a>`).join('');
  }

  /* Note de source datée, en bas de chaque page d'information */
  function sourceNoteHtml() {
    return `<div class="public-note">
        ⚠️ Montants indicatifs repris de la <strong>brochure ASC 2026 du CSE Central La Poste</strong>, <strong>sans valeur contractuelle</strong>. Site non officiel et bénévole : vérifiez toujours auprès du CSE Central.
        <br>Page mise à jour le ${DERNIERE_MAJ} · <a href="methode-sources.html">Méthode et sources</a>
      </div>`;
  }

  /* Remplit les zones communes d'une page publique (le HTML est aussi pré-écrit par outils/generer.js) */
  function renderPublicPage(activeId) {
    const zones = { 'asc-header': publicHeaderHtml(activeId), 'asc-footer': footerHtml(), publicCards: publicCardsHtml(activeId), 'asc-source': sourceNoteHtml() };
    Object.keys(zones).forEach(id => { const el = document.getElementById(id); if (el) el.innerHTML = zones[id]; });
    renderDisclaimer();
  }

  /* ── Bandeau + pop-up « non officiel, bénévole, images IA » ──
     Le pop-up s'affiche tant que le visiteur ne l'a pas validé (mémorisé sur son appareil). */
  const DISCLAIMER_KEY = 'asc_sim_disclaimer_ack_v1';
  function renderDisclaimer() {
    if (document.getElementById('asc-disclaimer-banner')) return;
    document.body.insertAdjacentHTML('afterbegin', `
      <div id="asc-disclaimer-banner" class="asc-disclaimer-banner" data-noprint>
        ⚠️ Simulateur <strong>non officiel</strong>, créé et géré bénévolement par un postier — non affilié à La Poste ni au CSE Central.
        Images générées par l'IA Gemini. <a href="mentions-legales.html">En savoir plus</a>
      </div>`);
    let acquitte = false;
    try { acquitte = !!localStorage.getItem(DISCLAIMER_KEY); } catch (e) { /* stockage indisponible */ }
    if (acquitte) return;
    document.body.insertAdjacentHTML('beforeend', `
      <div id="asc-disclaimer-modal" class="asc-disclaimer-modal" role="dialog" aria-modal="true" aria-labelledby="asc-disclaimer-title" data-noprint>
        <div class="box">
          <span class="tag">⚠️ À lire avant de commencer</span>
          <h2 id="asc-disclaimer-title">Site non officiel et bénévole</h2>
          <p>Ce simulateur est un outil <strong>indépendant</strong>, créé sur son temps libre par un postier. Il n'est ni édité, ni validé, ni relu par La Poste, le CSE Central ou tout autre organisme officiel.</p>
          <p>Les montants affichés sont des <strong>estimations indicatives</strong>, sans valeur contractuelle. Seuls votre relevé de droits et les services officiels du CSE font foi.</p>
          <p><strong>Toutes les images</strong> de ce site ont été <strong>générées par l'IA Gemini</strong> (Google) ; elles ne représentent pas de vraies personnes ni de vrais lieux.</p>
          <button type="button" id="asc-disclaimer-ack-btn">J'ai compris, accéder au site</button>
        </div>
      </div>`);
    document.getElementById('asc-disclaimer-ack-btn').onclick = () => {
      try { localStorage.setItem(DISCLAIMER_KEY, '1'); } catch (e) { /* stockage indisponible */ }
      document.getElementById('asc-disclaimer-modal').remove();
    };
  }

  /* ── Google Analytics : chargé après l'affichage de la page (perf) ── */
  const ANALYTICS_ID = 'G-2449CKTRX4';
  function loadAnalytics() {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', ANALYTICS_ID);
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ANALYTICS_ID;
    document.head.appendChild(s);
  }
  window.addEventListener('load', () => (window.requestIdleCallback || setTimeout)(loadAnalytics));

  /* ── Tableaux de barèmes par tranche : <div data-bareme="periscoPct" data-unit="pct" data-cols="Taux">
     Plusieurs colonnes : data-bareme="cvPct,cvMax" data-unit="pct,eur" data-cols="Taux,Plafond". ── */
  const UNITES = {
    pct: v => v + ' %', eur: fmt2, jour: v => fmt2(v) + ' / jour', heure: v => fmt2(v) + ' / h', titre: v => fmt2(v) + ' / titre',
  };
  function baremeTableHtml(bareme, unit, cols) {
    const cles = bareme.split(','), unites = unit.split(','), titres = cols.split(',');
    const series = cles.map(c => c.split('.').reduce((o, k) => (o == null ? o : o[k]), BAREMES));
    return `<table class="bareme-table"><thead><tr><th>Tranche</th><th>Quotient familial</th>${titres.map(c => `<th>${escapeHtml(c)}</th>`).join('')}</tr></thead><tbody>
        ${RANGES.map((r, i) => `<tr><td>T${i + 1}</td><td>${r}</td>${series.map((s, j) => `<td>${UNITES[unites[j]](s[i])}</td>`).join('')}</tr>`).join('')}
      </tbody></table>`;
  }
  function fillBaremeTables() {
    document.querySelectorAll('[data-bareme]').forEach(el => {
      el.innerHTML = baremeTableHtml(el.getAttribute('data-bareme'), el.getAttribute('data-unit'), el.getAttribute('data-cols'));
    });
  }

  /* ── Constantes dans les textes : <span data-c="CONSTANTES.sport"> ──
     data-c = chemin dans ASC, ou produit de chemins et de nombres (ex. « CONSTANTES.cesuDotation*BAREMES.cesuTitre.3 »,
     « BAREMES.cvPct.4*6 » = 35 % de 600 €) ; data-raw => nombre brut, sinon montant en €.
     Un chemin seul vers un texte (ex. « RANGES.3 ») affiche ce texte tel quel. */
  function constanteTexte(expr, brut) {
    const lire = chemin => chemin.split('.').reduce((o, k) => (o == null ? o : o[k]), api);
    if (typeof lire(expr) === 'string') return lire(expr);
    const v = expr.split('*').reduce((produit, terme) => {
      const n = isNaN(terme) ? lire(terme) : Number(terme);
      return typeof n === 'number' && typeof produit === 'number' ? produit * n : null;
    }, 1);
    if (typeof v !== 'number') return null;
    return brut ? v.toLocaleString('fr-FR') : fmt2(v);
  }
  function fillConstants() {
    document.querySelectorAll('[data-c]').forEach(el => {
      const texte = constanteTexte(el.getAttribute('data-c'), el.hasAttribute('data-raw'));
      if (texte !== null) el.textContent = texte;
    });
  }
  document.addEventListener('DOMContentLoaded', () => { fillConstants(); fillBaremeTables(); });

  const api = {
    PROFILE_KEY, DERNIERE_MAJ, TMAX, RANGES, BAREMES, CONSTANTES, LINKS, LIENS_COMPLEMENTAIRES, PAGES,
    num, fmt, fmt2, escapeHtml,
    trancheIndex, defaultProfile, loadProfile, saveProfile, clearProfile, computeQF,
    newAids, sumAids, loadBilan, saveBilan, showResults,
    SITE, PAGES_LEGALES, potentielIndicatif, PUBLIC_PAGES, renderPublicPage, renderDisclaimer,
    publicHeaderHtml, publicCardsHtml, sourceNoteHtml, footerHtml, baremeTableHtml, constanteTexte,
    renderHeader, renderFooter, profileBanner, renderSidebar,
    bindLinks, linkCheques, renderAidCards, renderNoProfile, renderMobileCalc, fillConstants,
  };
  return api;
})();
