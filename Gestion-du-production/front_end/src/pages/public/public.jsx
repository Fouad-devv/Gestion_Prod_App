import { useNavigate } from 'react-router-dom';
import { useKeycloak } from '@react-keycloak/web';
import { useEffect, useState } from 'react';
import {
  FiActivity,
  FiPackage,
  FiTrendingUp,
  FiCpu,
  FiLayers,
  FiClipboard,
  FiSettings,
  FiPieChart,
  FiAlertCircle,
} from 'react-icons/fi';

/* ─── Inline styles for animations not available via Tailwind ─── */
const globalStyles = `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=DM+Sans:wght@300;400;500&display=swap');

  *, *::before, *::after { box-sizing: border-box; }

  body { margin: 0; }

  .gp-root {
    font-family: 'DM Sans', sans-serif;
    background: #0a0a0a;
    color: #e8e0d5;
    min-height: 100vh;
    overflow-x: hidden;
  }

  .display-font { font-family: 'Syne', sans-serif; }

  /* Noise texture overlay */
  .gp-root::before {
    content: '';
    position: fixed;
    inset: 0;
    background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.04'/%3E%3C/svg%3E");
    pointer-events: none;
    z-index: 0;
    opacity: 0.4;
  }

  /* Animated grid lines */
  .grid-bg {
    position: fixed;
    inset: 0;
    background-image:
      linear-gradient(rgba(234, 130, 20, 0.04) 1px, transparent 1px),
      linear-gradient(90deg, rgba(234, 130, 20, 0.04) 1px, transparent 1px);
    background-size: 60px 60px;
    pointer-events: none;
    z-index: 0;
  }

  /* Glow blob */
  .glow-blob {
    position: fixed;
    width: 600px;
    height: 600px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(234, 130, 20, 0.12) 0%, transparent 70%);
    top: -100px;
    right: -150px;
    pointer-events: none;
    z-index: 0;
    animation: blobFloat 8s ease-in-out infinite;
  }

  @keyframes blobFloat {
    0%, 100% { transform: translate(0, 0) scale(1); }
    50% { transform: translate(-30px, 40px) scale(1.05); }
  }

  /* Fade-in stagger */
  .fade-up {
    opacity: 0;
    transform: translateY(28px);
    animation: fadeUp 0.7s cubic-bezier(0.22, 1, 0.36, 1) forwards;
  }
  .delay-1 { animation-delay: 0.1s; }
  .delay-2 { animation-delay: 0.22s; }
  .delay-3 { animation-delay: 0.34s; }
  .delay-4 { animation-delay: 0.46s; }
  .delay-5 { animation-delay: 0.58s; }
  .delay-6 { animation-delay: 0.70s; }

  @keyframes fadeUp {
    to { opacity: 1; transform: translateY(0); }
  }

  /* Ticker */
  .ticker-track {
    display: flex;
    animation: ticker 28s linear infinite;
    width: max-content;
  }
  @keyframes ticker {
    from { transform: translateX(0); }
    to   { transform: translateX(-50%); }
  }

  /* Module cards hover */
  .module-card {
    background: rgba(255,255,255,0.025);
    border: 1px solid rgba(255,255,255,0.07);
    border-radius: 12px;
    padding: 28px;
    transition: border-color 0.25s, background 0.25s, transform 0.25s;
    cursor: default;
    position: relative;
    overflow: hidden;
  }
  .module-card::before {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(135deg, rgba(234,130,20,0.08), transparent);
    opacity: 0;
    transition: opacity 0.3s;
  }
  .module-card:hover {
    border-color: rgba(234,130,20,0.4);
    background: rgba(234,130,20,0.05);
    transform: translateY(-3px);
  }
  .module-card:hover::before { opacity: 1; }

  /* Stat counter */
  .stat-box {
    border: 1px solid rgba(255,255,255,0.08);
    border-radius: 12px;
    padding: 24px 28px;
    background: rgba(255,255,255,0.02);
    position: relative;
    overflow: hidden;
  }
  .stat-box::after {
    content: '';
    position: absolute;
    bottom: 0; left: 0;
    width: 100%; height: 2px;
    background: linear-gradient(90deg, #ea8214, transparent);
  }

  /* CTA button */
  .btn-primary {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    background: #ea8214;
    color: #0a0a0a;
    font-family: 'Syne', sans-serif;
    font-weight: 800;
    font-size: 15px;
    letter-spacing: 0.03em;
    padding: 14px 32px;
    border-radius: 8px;
    border: none;
    cursor: pointer;
    transition: background 0.2s, transform 0.15s, box-shadow 0.2s;
    box-shadow: 0 0 0 0 rgba(234,130,20,0.5);
  }
  .btn-primary:hover {
    background: #f59332;
    transform: translateY(-2px);
    box-shadow: 0 8px 30px rgba(234,130,20,0.3);
  }
  .btn-primary:active { transform: translateY(0); }

  /* Pill badge */
  .pill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    background: rgba(234,130,20,0.12);
    border: 1px solid rgba(234,130,20,0.3);
    color: #ea8214;
    font-size: 12px;
    font-weight: 500;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    padding: 5px 12px;
    border-radius: 100px;
  }

  .divider {
    border: none;
    border-top: 1px solid rgba(255,255,255,0.07);
    margin: 0;
  }

  .accent { color: #ea8214; }
`;

/* ─── Ticker items ─── */
const tickerItems = [
  'Ordres de fabrication',
  'Gestion des stocks',
  'Suivi en temps réel',
  'Tableaux de bord',
  'Traçabilité',
  'Planification',
  'Contrôle qualité',
  'Analyse des rendements',
  'Gestion des équipes',
];

/* ─── Module definitions ─── */
const modules = [
  {
    icon: <FiPackage size={22} />,
    color: '#ea8214',
    title: 'Ordres de fabrication',
    desc: 'Créez et suivez vos OF du lancement à la clôture.',
  },
  {
    icon: <FiLayers size={22} />,
    color: '#60a5fa',
    title: 'Gestion des stocks',
    desc: 'Matières premières, en-cours et produits finis en un seul endroit.',
  },
  {
    icon: <FiActivity size={22} />,
    color: '#34d399',
    title: 'Suivi de production',
    desc: 'Visualisez l\'avancement des lignes en temps réel.',
  },
  {
    icon: <FiClipboard size={22} />,
    color: '#c084fc',
    title: 'Contrôle qualité',
    desc: 'Non-conformités, rebuts et actions correctives intégrés.',
  },
  {
    icon: <FiCpu size={22} />,
    color: '#f472b6',
    title: 'MES & Machines',
    desc: 'Connectez vos équipements et collectez les données automatiquement.',
  },
  {
    icon: <FiPieChart size={22} />,
    color: '#ea8214',
    title: 'Reporting & KPIs',
    desc: 'TRS, OEE, taux de rebut — exportez en PDF, Excel ou CSV.',
  },
];

/* ─── Features list ─── */
const features = [
  'Gestion complète des ordres de fabrication',
  'Suivi des stocks et des nomenclatures (BOM)',
  'Planning de production interactif (Gantt)',
  'Contrôle qualité et gestion des non-conformités',
  'Calcul du TRS / OEE par machine et par ligne',
  'Traçabilité lot et série end-to-end',
  'Rapports exportables (PDF, Excel, CSV)',
  'API REST sécurisée avec authentification JWT',
];

/* ─── Stats ─── */
const stats = [
  { value: '+35%', label: 'productivité moyenne' },
  { value: '–28%', label: 'taux de rebut' },
  { value: 'Temps réel', label: 'visibilité atelier' },
  { value: 'ISO 9001', label: 'traçabilité conforme' },
];

/* ════════════════════════════════════════════════
   COMPONENT
════════════════════════════════════════════════ */
export const Public = () => {
  const { keycloak, initialized } = useKeycloak();
  const navigate = useNavigate();
  const [count, setCount] = useState(0);

  

  const handleLogin = () => {
    keycloak.login({ redirectUri: window.location.origin + '/home' });
  };

  

  return (
    <div className="gp-root">
      <style>{globalStyles}</style>
      <div className="grid-bg" />
      <div className="glow-blob" />

      {/* ── HEADER ── */}
      <header style={{
        position: 'sticky', top: 0, zIndex: 50,
        background: 'rgba(10,10,10,0.85)',
        backdropFilter: 'blur(16px)',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
      }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 24px', height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 36, height: 36, background: '#ea8214', borderRadius: 8,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <FiSettings color="#0a0a0a" size={18} />
            </div>
            <span className="display-font" style={{ fontSize: 20, fontWeight: 800, color: '#fff', letterSpacing: '-0.01em' }}>GP</span>
            <span style={{ color: 'rgba(255,255,255,0.2)', margin: '0 4px' }}>|</span>
            <span style={{ fontSize: 13, color: '#888', fontWeight: 300 }}>Gestion de Production</span>
          </div>

          <button onClick={handleLogin} className="btn-primary" style={{ padding: '9px 22px', fontSize: 13 }}>
            Se connecter
          </button>
        </div>
      </header>

      {/* ── HERO ── */}
      <section style={{ maxWidth: 1200, margin: '0 auto', padding: '80px 24px 60px', position: 'relative', zIndex: 1 }}>
        <div className="fade-up delay-1" style={{ marginBottom: 20 }}>
          <span className="pill">
            <FiAlertCircle size={11} />
            Industrie 4.0 — Production intelligente
          </span>
        </div>

        <h1 className="display-font fade-up delay-2" style={{
          fontSize: 'clamp(42px, 7vw, 80px)',
          fontWeight: 800,
          lineHeight: 1.05,
          letterSpacing: '-0.03em',
          color: '#fff',
          maxWidth: 780,
          marginBottom: 24,
        }}>
          Maîtrisez votre<br />
          <span className="accent">production</span><br />
          de bout en bout.
        </h1>

        <p className="fade-up delay-3" style={{
          fontSize: 18, fontWeight: 300, color: '#9e9589',
          maxWidth: 520, lineHeight: 1.75, marginBottom: 40,
        }}>
          Pilotez vos lignes, gérez vos stocks et analysez vos performances industrielles depuis une seule plateforme connectée.
        </p>

        <div className="fade-up delay-4" style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center' }}>
          <button onClick={handleLogin} className="btn-primary">
            Accéder à la plateforme
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </button>
          <span style={{ fontSize: 13, color: '#555' }}>Authentification Keycloak sécurisée</span>
        </div>
      </section>

      {/* ── TICKER ── */}
      <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', borderBottom: '1px solid rgba(255,255,255,0.06)', overflow: 'hidden', position: 'relative', zIndex: 1, background: 'rgba(234,130,20,0.03)' }}>
        <div style={{ padding: '14px 0' }}>
          <div className="ticker-track">
            {[...tickerItems, ...tickerItems].map((item, i) => (
              <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 20, padding: '0 28px', fontSize: 13, color: '#6b6055', whiteSpace: 'nowrap', letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                <span style={{ color: '#ea8214', fontSize: 16 }}>◆</span>
                {item}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* ── TWO-COLUMN ── */}
      <section style={{ maxWidth: 1200, margin: '0 auto', padding: '80px 24px', position: 'relative', zIndex: 1 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 48, alignItems: 'start' }}>

          {/* Features */}
          <div className="fade-up delay-1">
            <p style={{ fontSize: 12, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#ea8214', marginBottom: 16 }}>Fonctionnalités</p>
            <h2 className="display-font" style={{ fontSize: 34, fontWeight: 800, color: '#fff', lineHeight: 1.15, marginBottom: 32, letterSpacing: '-0.02em' }}>
              Tout ce dont vous avez besoin
            </h2>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 14 }}>
              {features.map((f, i) => (
                <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 12, fontSize: 15, color: '#c4bdb5', lineHeight: 1.5 }}>
                  <span style={{ color: '#ea8214', marginTop: 2, flexShrink: 0 }}>
                    <FiTrendingUp size={15} />
                  </span>
                  {f}
                </li>
              ))}
            </ul>
          </div>

          {/* Stats */}
          <div className="fade-up delay-2">
            <p style={{ fontSize: 12, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#ea8214', marginBottom: 16 }}>Impact mesuré</p>
            <h2 className="display-font" style={{ fontSize: 34, fontWeight: 800, color: '#fff', lineHeight: 1.15, marginBottom: 32, letterSpacing: '-0.02em' }}>
              Des résultats concrets
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              {stats.map((s, i) => (
                <div key={i} className="stat-box">
                  <div className="display-font" style={{ fontSize: 32, fontWeight: 800, color: '#ea8214', lineHeight: 1, marginBottom: 8 }}>{s.value}</div>
                  <div style={{ fontSize: 13, color: '#7a7068', lineHeight: 1.4 }}>{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <hr className="divider" />

      {/* ── MODULES GRID ── */}
      <section style={{ maxWidth: 1200, margin: '0 auto', padding: '80px 24px', position: 'relative', zIndex: 1 }}>
        <div style={{ textAlign: 'center', marginBottom: 56 }}>
          <p style={{ fontSize: 12, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#ea8214', marginBottom: 12 }}>Modules</p>
          <h2 className="display-font" style={{ fontSize: 38, fontWeight: 800, color: '#fff', letterSpacing: '-0.02em' }}>
            Une plateforme, six modules
          </h2>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
          {modules.map((m, i) => (
            <div key={i} className={`module-card fade-up delay-${Math.min(i + 1, 6)}`}>
              <div style={{
                width: 44, height: 44, borderRadius: 10,
                background: `${m.color}18`,
                border: `1px solid ${m.color}30`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: m.color, marginBottom: 18,
              }}>
                {m.icon}
              </div>
              <h4 className="display-font" style={{ fontSize: 17, fontWeight: 700, color: '#fff', marginBottom: 8, letterSpacing: '-0.01em' }}>{m.title}</h4>
              <p style={{ fontSize: 14, color: '#7a7068', lineHeight: 1.65, margin: 0 }}>{m.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <hr className="divider" />

      {/* ── CTA BANNER ── */}
      <section style={{ maxWidth: 1200, margin: '0 auto', padding: '80px 24px', position: 'relative', zIndex: 1 }}>
        <div style={{
          background: 'linear-gradient(135deg, rgba(234,130,20,0.12) 0%, rgba(234,130,20,0.04) 100%)',
          border: '1px solid rgba(234,130,20,0.2)',
          borderRadius: 20,
          padding: '56px 48px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 32,
          position: 'relative',
          overflow: 'hidden',
        }}>
          {/* decorative corner */}
          <div style={{ position: 'absolute', top: -40, right: -40, width: 200, height: 200, borderRadius: '50%', background: 'rgba(234,130,20,0.08)', pointerEvents: 'none' }} />

          <div>
            <h3 className="display-font" style={{ fontSize: 32, fontWeight: 800, color: '#fff', letterSpacing: '-0.02em', marginBottom: 10 }}>
              Prêt à optimiser votre atelier ?
            </h3>
            <p style={{ fontSize: 16, color: '#9e9589', maxWidth: 420, lineHeight: 1.65 }}>
              Connectez-vous et commencez à piloter votre production en temps réel dès aujourd'hui.
            </p>
          </div>

          <button onClick={handleLogin} className="btn-primary" style={{ fontSize: 16, padding: '16px 36px', flexShrink: 0 }}>
            Accéder maintenant
          </button>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer style={{
        borderTop: '1px solid rgba(255,255,255,0.06)',
        position: 'relative', zIndex: 1,
        background: 'rgba(0,0,0,0.4)',
      }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '28px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 24, height: 24, background: '#ea8214', borderRadius: 5, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <FiSettings color="#0a0a0a" size={12} />
            </div>
            <span className="display-font" style={{ fontSize: 14, fontWeight: 800, color: '#fff' }}>GP</span>
          </div>
          <p style={{ fontSize: 13, color: '#4a4540', margin: 0 }}>
            © 2026 GP — Système de Gestion de Production Industrielle
          </p>
        </div>
      </footer>
    </div>
  );
};