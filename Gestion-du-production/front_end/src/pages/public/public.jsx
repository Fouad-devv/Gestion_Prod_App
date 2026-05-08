import { useKeycloak } from '@react-keycloak/web';
import {
  FiActivity, FiPackage, FiTrendingUp, FiCpu, FiLayers,
  FiClipboard, FiSettings, FiPieChart, FiArrowRight,
  FiCheck, FiShield, FiZap, FiBarChart2, FiTruck, FiRefreshCw,
} from 'react-icons/fi';

/* ─── Global styles ──────────────────────────────────────────────── */
const globalStyles = `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=Inter:wght@300;400;500;600&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  .gp-root {
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
    background: #080b0f;
    color: #e2e8f0;
    min-height: 100vh;
    overflow-x: hidden;
  }

  .display { font-family: 'Syne', sans-serif; }

  /* Background layers */
  .bg-radial {
    position: fixed; inset: 0; pointer-events: none; z-index: 0;
    background:
      radial-gradient(ellipse 90% 55% at 50% -10%, rgba(234,130,20,0.09) 0%, transparent 60%),
      radial-gradient(ellipse 50% 40% at 85% 85%, rgba(96,165,250,0.04) 0%, transparent 50%);
  }
  .grid-overlay {
    position: fixed; inset: 0; pointer-events: none; z-index: 0;
    background-image:
      linear-gradient(rgba(255,255,255,0.018) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255,255,255,0.018) 1px, transparent 1px);
    background-size: 72px 72px;
    -webkit-mask-image: radial-gradient(ellipse 80% 60% at 50% 0%, black 0%, transparent 100%);
    mask-image: radial-gradient(ellipse 80% 60% at 50% 0%, black 0%, transparent 100%);
  }
  .glow-blob {
    position: fixed;
    width: 700px; height: 700px; border-radius: 50%;
    background: radial-gradient(circle, rgba(234,130,20,0.14) 0%, transparent 68%);
    top: -140px; right: -180px;
    pointer-events: none; z-index: 0;
    animation: blobFloat 9s ease-in-out infinite;
  }
  @keyframes blobFloat {
    0%,100% { transform: translate(0,0) scale(1); }
    50% { transform: translate(-35px, 50px) scale(1.06); }
  }

  /* Nav */
  .nav {
    position: sticky; top: 0; z-index: 50;
    background: rgba(8,11,15,0.82);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    border-bottom: 1px solid rgba(255,255,255,0.055);
  }
  .nav-inner {
    max-width: 1200px; margin: 0 auto;
    padding: 0 32px; height: 68px;
    display: flex; align-items: center; justify-content: space-between; gap: 16px;
  }
  .nav-brand { display: flex; align-items: center; gap: 10px; text-decoration: none; }
  .nav-icon-wrap {
    width: 38px; height: 38px; border-radius: 10px;
    background: linear-gradient(135deg, #ea8214 0%, #f59332 100%);
    display: flex; align-items: center; justify-content: center;
    box-shadow: 0 0 24px rgba(234,130,20,0.35);
    flex-shrink: 0;
  }
  .nav-name { font-family: 'Syne', sans-serif; font-size: 18px; font-weight: 800; color: #fff; letter-spacing: -0.01em; }
  .nav-sep { color: rgba(255,255,255,0.18); margin: 0 6px; }
  .nav-tagline { font-size: 13px; color: #4a5568; font-weight: 300; }
  .nav-links { display: flex; align-items: center; gap: 28px; }
  .nav-link { font-size: 14px; color: #64748b; text-decoration: none; transition: color 0.2s; font-weight: 450; }
  .nav-link:hover { color: #e2e8f0; }

  /* Buttons */
  .btn-primary {
    display: inline-flex; align-items: center; justify-content: center; gap: 8px;
    background: linear-gradient(135deg, #ea8214 0%, #f59332 100%);
    color: #080b0f;
    font-family: 'Syne', sans-serif; font-weight: 800; font-size: 14px;
    letter-spacing: 0.02em;
    padding: 12px 26px; border-radius: 9px; border: none;
    cursor: pointer; transition: all 0.2s;
    box-shadow: 0 4px 20px rgba(234,130,20,0.28);
    white-space: nowrap;
  }
  .btn-primary:hover { transform: translateY(-2px); box-shadow: 0 10px 32px rgba(234,130,20,0.42); filter: brightness(1.06); }
  .btn-primary:active { transform: translateY(0); }
  .btn-primary-lg { padding: 16px 36px; font-size: 16px; border-radius: 10px; }

  .btn-ghost {
    display: inline-flex; align-items: center; justify-content: center; gap: 8px;
    background: rgba(255,255,255,0.04);
    color: #94a3b8; font-size: 14px; font-weight: 500;
    padding: 12px 26px; border-radius: 9px;
    border: 1px solid rgba(255,255,255,0.08);
    cursor: pointer; transition: all 0.2s; white-space: nowrap;
  }
  .btn-ghost:hover { background: rgba(255,255,255,0.08); color: #e2e8f0; border-color: rgba(255,255,255,0.14); }

  /* Badge */
  .badge {
    display: inline-flex; align-items: center; gap: 7px;
    background: rgba(234,130,20,0.1); border: 1px solid rgba(234,130,20,0.28);
    color: #ea8214; font-size: 11px; font-weight: 600;
    letter-spacing: 0.1em; text-transform: uppercase;
    padding: 5px 13px; border-radius: 100px;
  }
  .badge-dot { width: 6px; height: 6px; border-radius: 50%; background: #ea8214; animation: bpulse 2s ease-in-out infinite; }
  @keyframes bpulse { 0%,100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.5; transform: scale(0.85); } }

  /* Hero */
  .hero {
    max-width: 1200px; margin: 0 auto; padding: 96px 32px 80px;
    display: grid; grid-template-columns: 1fr 1fr; gap: 72px; align-items: center;
    position: relative; z-index: 1;
  }
  .hero-h1 {
    font-family: 'Syne', sans-serif;
    font-size: clamp(42px, 5.5vw, 72px);
    font-weight: 800; line-height: 1.04; letter-spacing: -0.035em;
    color: #fff; margin-bottom: 24px;
  }
  .hero-sub { font-size: 17px; color: #4a5568; line-height: 1.78; max-width: 460px; margin-bottom: 40px; }
  .hero-cta { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
  .hero-note { font-size: 12px; color: #334155; display: flex; align-items: center; gap: 6px; }
  .accent { color: #ea8214; }
  .accent-blue { color: #60a5fa; }

  /* Dashboard mock */
  .dash-mock {
    background: rgba(15,20,28,0.95);
    border: 1px solid rgba(255,255,255,0.08);
    border-radius: 18px;
    overflow: hidden;
    box-shadow:
      0 48px 96px rgba(0,0,0,0.6),
      0 0 0 1px rgba(255,255,255,0.04),
      inset 0 1px 0 rgba(255,255,255,0.07);
    transform: perspective(1000px) rotateY(-5deg) rotateX(2deg) scale(0.96);
    transition: transform 0.5s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .dash-mock:hover { transform: perspective(1000px) rotateY(0deg) rotateX(0deg) scale(1); }
  .dash-topbar {
    background: rgba(255,255,255,0.03); border-bottom: 1px solid rgba(255,255,255,0.06);
    padding: 12px 16px; display: flex; align-items: center; justify-content: space-between;
  }
  .dash-dots { display: flex; gap: 6px; }
  .dash-dot { width: 10px; height: 10px; border-radius: 50%; }
  .dash-body { padding: 16px; display: flex; flex-direction: column; gap: 12px; }
  .dash-cards { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; }
  .dash-card { border-radius: 9px; padding: 12px 14px; border: 1px solid rgba(255,255,255,0.06); }
  .dash-cv { font-family: 'Syne', sans-serif; font-size: 20px; font-weight: 800; line-height: 1; margin-bottom: 4px; }
  .dash-cl { font-size: 9px; color: #475569; letter-spacing: 0.06em; text-transform: uppercase; }
  .dash-chart { background: rgba(255,255,255,0.02); border-radius: 9px; height: 86px; padding: 10px 12px; border: 1px solid rgba(255,255,255,0.05); display: flex; flex-direction: column; gap: 6px; }
  .dash-chart-label { font-size: 9px; color: #334155; letter-spacing: 0.06em; text-transform: uppercase; }
  .dash-bars { display: flex; align-items: flex-end; gap: 5px; flex: 1; }
  .dash-bar { flex: 1; border-radius: 3px 3px 0 0; }
  .dash-rows { border-radius: 9px; overflow: hidden; border: 1px solid rgba(255,255,255,0.05); }
  .dash-row { display: flex; align-items: center; padding: 8px 12px; border-bottom: 1px solid rgba(255,255,255,0.04); gap: 10px; }
  .dash-row:last-child { border-bottom: none; }
  .dash-row-dot { width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; }
  .dash-row-ref { font-size: 10px; color: #94a3b8; font-family: monospace; flex: 1; }
  .dash-row-val { font-size: 10px; font-family: monospace; }
  .dash-badge { padding: 2px 8px; border-radius: 100px; font-size: 9px; font-weight: 700; letter-spacing: 0.04em; }

  /* Ticker */
  .ticker { border-top: 1px solid rgba(255,255,255,0.05); border-bottom: 1px solid rgba(255,255,255,0.05); overflow: hidden; background: rgba(234,130,20,0.02); position: relative; z-index: 1; }
  .ticker-track { display: flex; animation: tickerAnim 32s linear infinite; width: max-content; }
  @keyframes tickerAnim { from { transform: translateX(0); } to { transform: translateX(-50%); } }
  .ticker-item { display: inline-flex; align-items: center; gap: 20px; padding: 13px 28px; font-size: 11px; color: #334155; white-space: nowrap; letter-spacing: 0.08em; text-transform: uppercase; font-weight: 500; }
  .ticker-dia { color: #ea8214; font-size: 10px; }

  /* Stats strip */
  .stats-strip { background: rgba(255,255,255,0.01); border-top: 1px solid rgba(255,255,255,0.05); border-bottom: 1px solid rgba(255,255,255,0.05); position: relative; z-index: 1; }
  .stats-inner { max-width: 1200px; margin: 0 auto; padding: 0 32px; display: grid; grid-template-columns: repeat(4, 1fr); }
  .stat-item { padding: 44px 32px; position: relative; }
  .stat-item:not(:last-child)::after { content: ''; position: absolute; right: 0; top: 28%; height: 44%; width: 1px; background: rgba(255,255,255,0.07); }
  .stat-val { font-family: 'Syne', sans-serif; font-size: 42px; font-weight: 800; line-height: 1; margin-bottom: 8px; background: linear-gradient(135deg, #ea8214 0%, #f59332 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; }
  .stat-lbl { font-size: 14px; color: #4a5568; line-height: 1.5; }

  /* Section util */
  .w { max-width: 1200px; margin: 0 auto; padding: 0 32px; position: relative; z-index: 1; }
  .section-lbl { font-size: 11px; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; color: #ea8214; margin-bottom: 12px; }
  .section-ttl { font-family: 'Syne', sans-serif; font-size: clamp(28px, 3.5vw, 40px); font-weight: 800; color: #fff; line-height: 1.12; letter-spacing: -0.025em; }
  .section-sub { font-size: 16px; color: #4a5568; line-height: 1.75; max-width: 500px; margin-top: 12px; }

  /* Features two-col */
  .features-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 64px; align-items: start; }
  .feature-item { display: flex; align-items: flex-start; gap: 12px; }
  .feature-icon { width: 22px; height: 22px; border-radius: 6px; background: rgba(234,130,20,0.1); border: 1px solid rgba(234,130,20,0.22); display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 2px; }

  /* Module cards */
  .modules-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; }
  .module-card {
    background: rgba(255,255,255,0.02);
    border: 1px solid rgba(255,255,255,0.065);
    border-radius: 14px; padding: 28px;
    transition: all 0.28s cubic-bezier(0.4, 0, 0.2, 1);
    cursor: default; position: relative; overflow: hidden;
  }
  .module-card::before { content: ''; position: absolute; inset: 0; border-radius: 14px; background: linear-gradient(135deg, rgba(234,130,20,0.06), transparent 60%); opacity: 0; transition: opacity 0.28s; pointer-events: none; }
  .module-card:hover { border-color: rgba(234,130,20,0.28); transform: translateY(-4px); box-shadow: 0 20px 48px rgba(0,0,0,0.35); }
  .module-card:hover::before { opacity: 1; }
  .module-num { font-family: 'Syne', sans-serif; font-size: 10px; font-weight: 800; letter-spacing: 0.12em; color: rgba(234,130,20,0.35); text-transform: uppercase; margin-bottom: 18px; }
  .module-icon-box { width: 48px; height: 48px; border-radius: 12px; display: flex; align-items: center; justify-content: center; margin-bottom: 18px; }
  .module-title { font-family: 'Syne', sans-serif; font-size: 16px; font-weight: 700; color: #e2e8f0; margin-bottom: 8px; letter-spacing: -0.01em; }
  .module-desc { font-size: 14px; color: #4a5568; line-height: 1.65; }

  /* Steps */
  .steps-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 0; position: relative; }
  .steps-grid::before { content: ''; position: absolute; top: 22px; left: calc(16.7% + 22px); right: calc(16.7% + 22px); height: 1px; background: linear-gradient(90deg, rgba(234,130,20,0.3), rgba(234,130,20,0.15), rgba(234,130,20,0.3)); pointer-events: none; }
  .step-card { text-align: center; padding: 0 24px; }
  .step-num-wrap { width: 44px; height: 44px; border-radius: 50%; background: rgba(234,130,20,0.1); border: 1px solid rgba(234,130,20,0.3); display: flex; align-items: center; justify-content: center; font-family: 'Syne', sans-serif; font-size: 16px; font-weight: 800; color: #ea8214; margin: 0 auto 20px; position: relative; z-index: 1; }
  .step-title { font-family: 'Syne', sans-serif; font-size: 16px; font-weight: 700; color: #e2e8f0; margin-bottom: 8px; }
  .step-desc { font-size: 14px; color: #4a5568; line-height: 1.65; }

  /* Tech stack */
  .tech-list { display: flex; flex-wrap: wrap; gap: 10px; }
  .tech-pill {
    display: inline-flex; align-items: center; gap: 7px;
    background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08);
    border-radius: 8px; padding: 7px 14px;
    font-size: 13px; color: #64748b; font-weight: 500;
    transition: all 0.2s;
  }
  .tech-pill:hover { border-color: rgba(255,255,255,0.15); color: #94a3b8; }

  /* CTA */
  .cta-box {
    background: linear-gradient(135deg, rgba(234,130,20,0.1) 0%, rgba(234,130,20,0.04) 60%, rgba(96,165,250,0.03) 100%);
    border: 1px solid rgba(234,130,20,0.18);
    border-radius: 22px; padding: 72px 56px;
    text-align: center; position: relative; overflow: hidden;
  }
  .cta-box::before { content: ''; position: absolute; top: -100px; left: 50%; transform: translateX(-50%); width: 400px; height: 400px; border-radius: 50%; background: rgba(234,130,20,0.05); pointer-events: none; }
  .cta-h2 { font-family: 'Syne', sans-serif; font-size: clamp(28px, 4vw, 48px); font-weight: 800; color: #fff; letter-spacing: -0.03em; margin-bottom: 16px; }
  .cta-sub { font-size: 17px; color: #4a5568; max-width: 460px; margin: 0 auto 40px; line-height: 1.7; }
  .cta-ctas { display: flex; align-items: center; justify-content: center; gap: 14px; flex-wrap: wrap; }

  /* Footer */
  .footer { border-top: 1px solid rgba(255,255,255,0.05); background: rgba(0,0,0,0.28); position: relative; z-index: 1; }
  .footer-inner { max-width: 1200px; margin: 0 auto; padding: 52px 32px 40px; display: grid; grid-template-columns: 1.4fr 1fr 1fr 1fr; gap: 40px; }
  .footer-bottom { max-width: 1200px; margin: 0 auto; padding: 20px 32px; border-top: 1px solid rgba(255,255,255,0.045); display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap; }
  .footer-col-title { font-size: 11px; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: #475569; margin-bottom: 18px; }
  .footer-link { display: block; font-size: 13px; color: #334155; margin-bottom: 10px; text-decoration: none; transition: color 0.2s; }
  .footer-link:hover { color: #94a3b8; }

  /* Divider */
  .hr { border: none; border-top: 1px solid rgba(255,255,255,0.06); margin: 0; }

  /* Animations */
  .fade-up { opacity: 0; transform: translateY(22px); animation: fuAnim 0.75s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
  .d1 { animation-delay: 0.05s; } .d2 { animation-delay: 0.15s; } .d3 { animation-delay: 0.25s; }
  .d4 { animation-delay: 0.35s; } .d5 { animation-delay: 0.45s; } .d6 { animation-delay: 0.55s; }
  @keyframes fuAnim { to { opacity: 1; transform: translateY(0); } }

  /* ── RESPONSIVE ── */
  @media (max-width: 1024px) {
    .hero { grid-template-columns: 1fr; gap: 56px; padding: 72px 24px 56px; }
    .dash-mock { transform: none; max-width: 520px; margin: 0 auto; }
    .dash-mock:hover { transform: none; }
    .features-grid { grid-template-columns: 1fr; gap: 48px; }
    .modules-grid { grid-template-columns: 1fr 1fr; }
    .footer-inner { grid-template-columns: 1fr 1fr; gap: 32px; }
    .stats-inner { padding: 0 24px; }
  }
  @media (max-width: 768px) {
    .nav-inner { padding: 0 20px; }
    .nav-links { display: none; }
    .hero { padding: 56px 20px 48px; }
    .w { padding: 0 20px; }
    .stats-inner { grid-template-columns: 1fr 1fr; padding: 0 20px; }
    .stat-item:nth-child(2)::after { display: none; }
    .stat-item { padding: 32px 20px; }
    .stat-val { font-size: 34px; }
    .modules-grid { grid-template-columns: 1fr; }
    .steps-grid { grid-template-columns: 1fr; gap: 32px; }
    .steps-grid::before { display: none; }
    .cta-box { padding: 48px 24px; }
    .footer-inner { grid-template-columns: 1fr 1fr; padding: 36px 20px 28px; }
    .footer-bottom { padding: 16px 20px; flex-direction: column; text-align: center; gap: 8px; }
  }
  @media (max-width: 520px) {
    .hero-cta { flex-direction: column; align-items: stretch; }
    .stats-inner { grid-template-columns: 1fr; }
    .stat-item::after { display: none !important; }
    .footer-inner { grid-template-columns: 1fr; }
    .cta-ctas { flex-direction: column; align-items: stretch; }
  }
`;

/* ─── Data ──────────────────────────────────────────────────────── */
const tickerItems = [
  'Ordres de fabrication', 'Gestion des stocks', 'Suivi temps réel',
  'Tableaux de bord', 'Traçabilité lot', 'Planification MRP',
  'Contrôle qualité', 'Analyse TRS / OEE', 'CBN automatique',
  'Comptabilité industrielle',
];

const stats = [
  { value: '+35%', label: 'Gain de productivité\nmoyenne constaté' },
  { value: '–28%', label: 'Réduction du\ntaux de rebut' },
  { value: '<2s', label: 'Temps de réponse\nde l\'interface' },
  { value: 'ISO 9001', label: 'Traçabilité\nconforme' },
];

const features = [
  'Ordres de fabrication — cycle complet lancement → clôture',
  'Nomenclatures (BOM) multi-niveaux avec taux de rebut',
  'Planification de la production (PIC / PDP / CBN)',
  'Calcul des besoins nets avec stock de sécurité',
  'Gestion des stocks matières, en-cours et produits finis',
  'Suivi des réceptions fournisseurs et livraisons clients',
  'Comptabilité en partie double (plan comptable 4 chiffres)',
  'Exportation PDF, Excel et CSV',
];

const modules = [
  { icon: <FiPackage size={20} />, color: '#ea8214', title: 'Ordres de fabrication', desc: 'Lancez, suivez et clôturez vos OF du premier lancement jusqu\'à la livraison finale.', num: '01' },
  { icon: <FiLayers size={20} />, color: '#60a5fa', title: 'Stocks & Nomenclatures', desc: 'Gérez les matières premières, l\'en-cours et les produits finis avec BOM multi-niveaux.', num: '02' },
  { icon: <FiBarChart2 size={20} />, color: '#34d399', title: 'PIC / PDP / CBN', desc: 'Planification industrielle complète : plan industriel, directeur et calcul des besoins.', num: '03' },
  { icon: <FiClipboard size={20} />, color: '#c084fc', title: 'Contrôle qualité', desc: 'Enregistrez les non-conformités, gérez les rebuts et déclenchez les actions correctives.', num: '04' },
  { icon: <FiTruck size={20} />, color: '#f472b6', title: 'Achats & Livraisons', desc: 'Ordres d\'achat fournisseurs, réceptions et livraisons clients intégrés au stock.', num: '05' },
  { icon: <FiPieChart size={20} />, color: '#fbbf24', title: 'Reporting & KPIs', desc: 'TRS, OEE, analyse des écarts, tableaux de bord exportables en temps réel.', num: '06' },
];

const steps = [
  { num: '1', title: 'Connectez-vous', desc: 'Authentification sécurisée via Keycloak. Vos droits d\'accès sont gérés par rôle.' },
  { num: '2', title: 'Configurez vos données', desc: 'Articles, nomenclatures, gammes, ressources — paramétrage guidé en quelques minutes.' },
  { num: '3', title: 'Pilotez en temps réel', desc: 'Lancez vos OF, suivez les stocks et analysez les performances depuis un seul écran.' },
];

const techStack = [
  { label: 'React 18', icon: '⚛' },
  { label: 'Node.js', icon: '🟢' },
  { label: 'MongoDB', icon: '🍃' },
  { label: 'Keycloak', icon: '🔑' },
  { label: 'Docker', icon: '🐳' },
  { label: 'REST API', icon: '⚡' },
];

/* ─── Mini Dashboard Mock ─────────────────────────────────────────── */
function DashMock() {
  const barHeights = [35, 55, 45, 70, 60, 80, 65, 90, 75, 85, 68, 92];
  return (
    <div className="dash-mock">
      {/* Top bar */}
      <div className="dash-topbar">
        <div className="dash-dots">
          <div className="dash-dot" style={{ background: '#ff5f57' }} />
          <div className="dash-dot" style={{ background: '#febc2e' }} />
          <div className="dash-dot" style={{ background: '#28c840' }} />
        </div>
        <span style={{ fontSize: 11, color: '#334155', fontFamily: 'monospace' }}>GP — Tableau de bord</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 10, color: '#22c55e' }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#22c55e', display: 'inline-block' }} />
          En ligne
        </div>
      </div>

      {/* Body */}
      <div className="dash-body">
        {/* KPI cards */}
        <div className="dash-cards">
          <div className="dash-card" style={{ background: 'rgba(234,130,20,0.06)', borderColor: 'rgba(234,130,20,0.18)' }}>
            <div className="dash-cv" style={{ color: '#ea8214' }}>4 280</div>
            <div className="dash-cl">Stock MP (kg)</div>
          </div>
          <div className="dash-card" style={{ background: 'rgba(96,165,250,0.06)', borderColor: 'rgba(96,165,250,0.18)' }}>
            <div className="dash-cv" style={{ color: '#60a5fa' }}>12</div>
            <div className="dash-cl">OF actifs</div>
          </div>
          <div className="dash-card" style={{ background: 'rgba(52,211,153,0.06)', borderColor: 'rgba(52,211,153,0.18)' }}>
            <div className="dash-cv" style={{ color: '#34d399' }}>87.4%</div>
            <div className="dash-cl">TRS ligne 1</div>
          </div>
        </div>

        {/* Chart */}
        <div className="dash-chart">
          <div className="dash-chart-label">Production hebdomadaire (unités)</div>
          <div className="dash-bars">
            {barHeights.map((h, i) => (
              <div key={i} className="dash-bar" style={{
                height: `${h}%`,
                background: i === barHeights.length - 1
                  ? 'linear-gradient(180deg, #ea8214, #f59332)'
                  : i >= barHeights.length - 4
                    ? 'rgba(234,130,20,0.4)'
                    : 'rgba(255,255,255,0.08)',
              }} />
            ))}
          </div>
        </div>

        {/* OF list */}
        <div className="dash-rows">
          {[
            { ref: 'OF-2026-00041', article: 'JANTE-17-N', qty: '200', statut: 'En cours', color: '#60a5fa', bg: 'rgba(96,165,250,0.1)' },
            { ref: 'OF-2026-00040', article: 'JANTE-15-A', qty: '150', statut: 'Lancé', color: '#34d399', bg: 'rgba(52,211,153,0.1)' },
            { ref: 'OF-2026-00039', article: 'JANTE-17-N', qty: '180', statut: 'Terminé', color: '#475569', bg: 'rgba(71,85,105,0.2)' },
          ].map((row, i) => (
            <div className="dash-row" key={i}>
              <div className="dash-row-dot" style={{ background: row.color }} />
              <span className="dash-row-ref">{row.ref}</span>
              <span style={{ fontSize: 10, color: '#64748b', flex: 1 }}>{row.article}</span>
              <span style={{ fontSize: 10, color: '#94a3b8', fontFamily: 'monospace' }}>×{row.qty}</span>
              <span className="dash-badge" style={{ color: row.color, background: row.bg }}>{row.statut}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════
   MAIN COMPONENT
════════════════════════════════════════════════ */
export const Public = () => {
  const { keycloak } = useKeycloak();

  const handleLogin = () => {
    keycloak.login({ redirectUri: window.location.origin + '/home' });
  };

  return (
    <div className="gp-root">
      <style>{globalStyles}</style>
      <div className="bg-radial" />
      <div className="grid-overlay" />
      <div className="glow-blob" />

      {/* ── NAVBAR ── */}
      <nav className="nav">
        <div className="nav-inner">
          <div className="nav-brand">
            <div className="nav-icon-wrap">
              <FiSettings color="#080b0f" size={18} strokeWidth={2.5} />
            </div>
            <span className="nav-name">GP</span>
            <span className="nav-sep">|</span>
            <span className="nav-tagline">Gestion de Production</span>
          </div>

          <div className="nav-links">
            <a className="nav-link" href="#modules">Modules</a>
            <a className="nav-link" href="#fonctionnalites">Fonctionnalités</a>
            <a className="nav-link" href="#comment">Comment ça marche</a>
          </div>

          <button onClick={handleLogin} className="btn-primary" style={{ padding: '9px 22px', fontSize: 13 }}>
            Se connecter
          </button>
        </div>
      </nav>

      {/* ── HERO ── */}
      <section className="hero">
        {/* Left */}
        <div>
          <div className="badge fade-up d1" style={{ marginBottom: 24 }}>
            <span className="badge-dot" />
            Industrie 4.0 — Production intelligente
          </div>

          <h1 className="hero-h1 fade-up d2">
            Maîtrisez votre<br />
            <span className="accent">production</span><br />
            de bout en bout.
          </h1>

          <p className="hero-sub fade-up d3">
            Pilotez vos lignes, gérez vos stocks et analysez vos performances industrielles depuis une seule plateforme connectée et sécurisée.
          </p>

          <div className="hero-cta fade-up d4">
            <button onClick={handleLogin} className="btn-primary">
              Accéder à la plateforme
              <FiArrowRight size={15} />
            </button>
            <span className="hero-note">
              <FiShield size={13} />
              Authentification Keycloak sécurisée
            </span>
          </div>
        </div>

        {/* Right — Dashboard mock */}
        <div className="fade-up d3">
          <DashMock />
        </div>
      </section>

      {/* ── TICKER ── */}
      <div className="ticker">
        <div style={{ padding: '0' }}>
          <div className="ticker-track">
            {[...tickerItems, ...tickerItems].map((item, i) => (
              <span key={i} className="ticker-item">
                <span className="ticker-dia">◆</span>
                {item}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* ── STATS ── */}
      <div className="stats-strip">
        <div className="stats-inner">
          {stats.map((s, i) => (
            <div key={i} className="stat-item">
              <div className="stat-val">{s.value}</div>
              <div className="stat-lbl" style={{ whiteSpace: 'pre-line' }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ── FEATURES ── */}
      <section id="fonctionnalites" style={{ padding: '96px 0', position: 'relative', zIndex: 1 }}>
        <div className="w">
          <div className="features-grid">
            {/* Left */}
            <div>
              <p className="section-lbl">Fonctionnalités</p>
              <h2 className="section-ttl">Tout ce dont votre<br />atelier a besoin</h2>
              <p className="section-sub">
                Une suite complète d'outils pensés pour les industriels — de la planification à l'analyse, en passant par la traçabilité.
              </p>
              <ul style={{ listStyle: 'none', padding: 0, marginTop: 36, display: 'flex', flexDirection: 'column', gap: 16 }}>
                {features.map((f, i) => (
                  <li key={i} className="feature-item">
                    <div className="feature-icon">
                      <FiCheck size={11} color="#ea8214" strokeWidth={2.5} />
                    </div>
                    <span style={{ fontSize: 15, color: '#94a3b8', lineHeight: 1.6 }}>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Right */}
            <div>
              <p className="section-lbl">Stack technique</p>
              <h2 className="section-ttl">Construit sur des technologies modernes</h2>
              <p className="section-sub">
                Architecture microservices, API REST sécurisée, base de données NoSQL — conçu pour la scalabilité et la fiabilité.
              </p>

              <div className="tech-list" style={{ marginTop: 32 }}>
                {techStack.map((t, i) => (
                  <span key={i} className="tech-pill">
                    <span>{t.icon}</span>
                    {t.label}
                  </span>
                ))}
              </div>

              {/* Mini visual */}
              <div style={{ marginTop: 36, background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 14, padding: 24 }}>
                <p style={{ fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#334155', marginBottom: 16 }}>Flux de données</p>
                {[
                  { from: 'Commande client', to: 'PDP → CBN', color: '#ea8214' },
                  { from: 'CBN', to: 'OF + OA générés', color: '#60a5fa' },
                  { from: 'Réception OA', to: 'Stock ↑ + Comptabilité', color: '#34d399' },
                  { from: 'Livraison', to: 'Stock ↓ + Écriture vente', color: '#c084fc' },
                ].map((row, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                    <span style={{ fontSize: 12, color: '#475569', flex: 1, textAlign: 'right' }}>{row.from}</span>
                    <span style={{ color: row.color, fontSize: 14 }}>→</span>
                    <span style={{ fontSize: 12, color: '#64748b', flex: 1 }}>{row.to}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <hr className="hr" />

      {/* ── MODULES ── */}
      <section id="modules" style={{ padding: '96px 0', position: 'relative', zIndex: 1 }}>
        <div className="w">
          <div style={{ textAlign: 'center', marginBottom: 60 }}>
            <p className="section-lbl">Modules</p>
            <h2 className="section-ttl" style={{ margin: '0 auto', maxWidth: 480 }}>
              Six modules intégrés, une seule plateforme
            </h2>
          </div>

          <div className="modules-grid">
            {modules.map((m, i) => (
              <div key={i} className={`module-card fade-up d${Math.min(i + 1, 6)}`}>
                <div className="module-num">MODULE {m.num}</div>
                <div className="module-icon-box" style={{ background: `${m.color}14`, border: `1px solid ${m.color}28`, color: m.color }}>
                  {m.icon}
                </div>
                <div className="module-title">{m.title}</div>
                <p className="module-desc">{m.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <hr className="hr" />

      {/* ── HOW IT WORKS ── */}
      <section id="comment" style={{ padding: '96px 0', position: 'relative', zIndex: 1 }}>
        <div className="w">
          <div style={{ textAlign: 'center', marginBottom: 60 }}>
            <p className="section-lbl">Comment ça marche</p>
            <h2 className="section-ttl" style={{ margin: '0 auto', maxWidth: 480 }}>
              Opérationnel en trois étapes
            </h2>
          </div>

          <div className="steps-grid">
            {steps.map((s, i) => (
              <div key={i} className="step-card">
                <div className="step-num-wrap">{s.num}</div>
                <div className="step-title">{s.title}</div>
                <p className="step-desc">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <hr className="hr" />

      {/* ── CTA BANNER ── */}
      <section style={{ padding: '80px 0', position: 'relative', zIndex: 1 }}>
        <div className="w">
          <div className="cta-box">
            <div style={{ position: 'relative', zIndex: 1 }}>
              <div className="badge" style={{ marginBottom: 24 }}>
                <FiZap size={11} />
                Prêt à démarrer
              </div>
              <h2 className="cta-h2">Prêt à optimiser votre atelier ?</h2>
              <p className="cta-sub">
                Connectez-vous et commencez à piloter votre production en temps réel dès aujourd'hui.
              </p>
              <div className="cta-ctas">
                <button onClick={handleLogin} className="btn-primary btn-primary-lg">
                  Accéder à la plateforme
                  <FiArrowRight size={16} />
                </button>
                <span style={{ fontSize: 13, color: '#334155', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <FiShield size={13} /> Authentification sécurisée
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="footer">
        <div className="footer-inner">
          {/* Brand */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: 'linear-gradient(135deg,#ea8214,#f59332)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <FiSettings color="#080b0f" size={14} />
              </div>
              <span style={{ fontFamily: 'Syne, sans-serif', fontSize: 16, fontWeight: 800, color: '#fff' }}>GP</span>
            </div>
            <p style={{ fontSize: 13, color: '#334155', lineHeight: 1.7, maxWidth: 220 }}>
              Système de gestion de production industrielle intégré — Industrie 4.0.
            </p>
          </div>

          {/* Modules */}
          <div>
            <div className="footer-col-title">Modules</div>
            {['Ordres de fabrication', 'Stocks & Nomenclatures', 'PDP / CBN / PIC', 'Contrôle qualité', 'Comptabilité'].map(l => (
              <span key={l} className="footer-link">{l}</span>
            ))}
          </div>

          {/* Planification */}
          <div>
            <div className="footer-col-title">Planification</div>
            {['Plan industriel (PIC)', 'Plan directeur (PDP)', 'Calcul besoins (CBN)', 'Ordres d\'achat', 'Suivi réceptions'].map(l => (
              <span key={l} className="footer-link">{l}</span>
            ))}
          </div>

          {/* Technique */}
          <div>
            <div className="footer-col-title">Technique</div>
            {['API REST', 'Keycloak SSO', 'Docker', 'MongoDB Atlas', 'React 18'].map(l => (
              <span key={l} className="footer-link">{l}</span>
            ))}
          </div>
        </div>

        <div className="footer-bottom">
          <p style={{ fontSize: 12, color: '#1e293b', margin: 0 }}>
            © 2026 GP — Système de Gestion de Production Industrielle
          </p>
          <p style={{ fontSize: 12, color: '#1e293b', margin: 0 }}>
            Projet S4 — École d'ingénieurs
          </p>
        </div>
      </footer>
    </div>
  );
};
