import { useKeycloak } from '@react-keycloak/web';
import { useState, useEffect } from 'react';
import {
  FiPackage, FiLayers, FiClipboard, FiSettings, FiPieChart,
  FiArrowRight, FiCheck, FiShield, FiZap, FiBarChart2, FiTruck,
} from 'react-icons/fi';

/* ══════════════════════════════════════════════════════
   ANIMATION HOOKS
══════════════════════════════════════════════════════ */
function useCounter(to, duration = 1400, delay = 0) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const tid = setTimeout(() => {
      let s = null;
      const run = (ts) => {
        if (!s) s = ts;
        const p = Math.min((ts - s) / duration, 1);
        const ease = 1 - Math.pow(1 - p, 3);
        setN(Math.round(ease * to));
        if (p < 1) requestAnimationFrame(run);
      };
      requestAnimationFrame(run);
    }, delay);
    return () => clearTimeout(tid);
  }, [to, duration, delay]);
  return n;
}

/* ══════════════════════════════════════════════════════
   SVG LINE CHART — smooth bezier + animated area fill
══════════════════════════════════════════════════════ */
function LineChart({ values, color, id, h = 64, delay = 600 }) {
  const [clip, setClip] = useState(0);
  useEffect(() => {
    const tid = setTimeout(() => {
      let s = null;
      const run = (ts) => {
        if (!s) s = ts;
        const p = Math.min((ts - s) / 1800, 1);
        setClip(1 - Math.pow(1 - p, 3));
        if (p < 1) requestAnimationFrame(run);
      };
      requestAnimationFrame(run);
    }, delay);
    return () => clearTimeout(tid);
  }, [delay]);

  const W = 300;
  const mn = Math.min(...values), mx = Math.max(...values);
  const rng = mx - mn || 1;
  const pts = values.map((v, i) => [
    (i / (values.length - 1)) * W,
    6 + (1 - (v - mn) / rng) * (h - 12),
  ]);

  const line = pts.reduce((acc, [x, y], i) => {
    if (i === 0) return `M ${x} ${y}`;
    const [px, py] = pts[i - 1];
    const cx = (px + x) / 2;
    return `${acc} C ${cx} ${py} ${cx} ${y} ${x} ${y}`;
  }, '');
  const area = `${line} L ${pts[pts.length - 1][0]} ${h} L 0 ${h} Z`;
  const last = pts[pts.length - 1];

  return (
    <svg viewBox={`0 0 ${W} ${h}`} width="100%" height={h}
      preserveAspectRatio="none" style={{ display: 'block', overflow: 'visible' }}>
      <defs>
        <linearGradient id={`lg${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.22" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
        <clipPath id={`lc${id}`}>
          <rect x="0" y="-10" width={clip * W} height={h + 20} />
        </clipPath>
      </defs>
      <path d={area} fill={`url(#lg${id})`} clipPath={`url(#lc${id})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="1.8"
        strokeLinecap="round" clipPath={`url(#lc${id})`} />
      {clip > 0.97 && (
        <>
          <circle cx={last[0]} cy={last[1]} r="5" fill={color} opacity="0.2" />
          <circle cx={last[0]} cy={last[1]} r="2.5" fill={color} />
        </>
      )}
    </svg>
  );
}

/* ══════════════════════════════════════════════════════
   BAR CHART — animated grow from bottom
══════════════════════════════════════════════════════ */
function BarChart({ values, delay = 350 }) {
  const [go, setGo] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setGo(true), delay);
    return () => clearTimeout(t);
  }, [delay]);
  const max = Math.max(...values);
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: '100%' }}>
      {values.map((v, i) => {
        const pct = (v / max) * 88;
        const isLast = i === values.length - 1;
        const isRecent = i >= values.length - 3;
        return (
          <div key={i} style={{
            flex: 1,
            height: go ? `${pct}%` : '3px',
            borderRadius: '3px 3px 0 0',
            background: isLast
              ? 'linear-gradient(180deg,#faa845,#ea8214)'
              : isRecent
                ? 'rgba(234,130,20,0.38)'
                : 'rgba(255,255,255,0.07)',
            transition: `height 1s cubic-bezier(0.22,1,0.36,1) ${i * 0.04}s`,
            boxShadow: isLast ? '0 0 14px rgba(234,130,20,0.55)' : 'none',
          }} />
        );
      })}
    </div>
  );
}

/* ══════════════════════════════════════════════════════
   DONUT RING — simple SVG arc
══════════════════════════════════════════════════════ */
function DonutRing({ pct, color, size = 52, strokeW = 5, delay = 800 }) {
  const [p, setP] = useState(0);
  useEffect(() => {
    const tid = setTimeout(() => {
      let s = null;
      const run = (ts) => {
        if (!s) s = ts;
        const t = Math.min((ts - s) / 1200, 1);
        setP((1 - Math.pow(1 - t, 3)) * pct);
        if (t < 1) requestAnimationFrame(run);
      };
      requestAnimationFrame(run);
    }, delay);
    return () => clearTimeout(tid);
  }, [pct, delay]);

  const r = (size - strokeW * 2) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (p / 100) * circ;
  const cx = size / 2;

  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
      <circle cx={cx} cy={cx} r={r} fill="none"
        stroke="rgba(255,255,255,0.06)" strokeWidth={strokeW} />
      <circle cx={cx} cy={cx} r={r} fill="none"
        stroke={color} strokeWidth={strokeW} strokeLinecap="round"
        strokeDasharray={circ} strokeDashoffset={offset}
        style={{ transition: 'stroke-dashoffset 0.05s' }} />
    </svg>
  );
}

/* ══════════════════════════════════════════════════════
   DASHBOARD MOCK
══════════════════════════════════════════════════════ */
const barData = [310, 420, 370, 500, 460, 590, 530, 575, 610, 670, 645, 710];
const trsData = [81, 84, 79, 87, 85, 90, 88, 86, 92, 89, 91, 94];
const stockData = [88, 82, 76, 91, 87, 79, 84, 93, 88, 85, 90, 94];

function DashMock() {
  const stock  = useCounter(4280, 1400, 200);
  const of     = useCounter(12,   900,  400);
  const trs    = useCounter(874,  1400, 300);

  return (
    <div style={{
      background: 'rgba(10,14,20,0.96)',
      border: '1px solid rgba(255,255,255,0.09)',
      borderRadius: 18,
      overflow: 'hidden',
      boxShadow: '0 56px 100px rgba(0,0,0,0.65), 0 0 0 1px rgba(255,255,255,0.04), inset 0 1px 0 rgba(255,255,255,0.08)',
      transform: 'perspective(1100px) rotateY(-6deg) rotateX(2.5deg) scale(0.97)',
      transition: 'transform 0.55s cubic-bezier(0.22,1,0.36,1)',
    }}
      onMouseEnter={e => e.currentTarget.style.transform = 'perspective(1100px) rotateY(0deg) rotateX(0deg) scale(1)'}
      onMouseLeave={e => e.currentTarget.style.transform = 'perspective(1100px) rotateY(-6deg) rotateX(2.5deg) scale(0.97)'}
    >
      {/* Top bar */}
      <div style={{
        background: 'rgba(255,255,255,0.025)', borderBottom: '1px solid rgba(255,255,255,0.07)',
        padding: '11px 16px', display: 'flex', alignItems: 'center', gap: 8,
      }}>
        <div style={{ display: 'flex', gap: 5 }}>
          {['#ff5f57','#febc2e','#28c840'].map((c, i) => (
            <div key={i} style={{ width: 9, height: 9, borderRadius: '50%', background: c }} />
          ))}
        </div>
        <div style={{ flex: 1, textAlign: 'center', fontSize: 11, color: '#334155', fontFamily: 'monospace' }}>
          GP — Tableau de bord production
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 10 }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#22c55e', display: 'inline-block', animation: 'lbPulse 2s ease-in-out infinite' }} />
          <span style={{ color: '#22c55e', fontWeight: 600 }}>En ligne</span>
        </div>
        <style>{`@keyframes lbPulse{0%,100%{opacity:1}50%{opacity:0.4}}`}</style>
      </div>

      {/* Body */}
      <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 11 }}>

        {/* KPI row */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
          {[
            { label: 'Stock MP (kg)', val: stock.toLocaleString('fr-FR'), color: '#ea8214', bg: 'rgba(234,130,20,0.07)', border: 'rgba(234,130,20,0.2)', pct: 73, sub: '+12% /sem' },
            { label: 'OF actifs', val: of, color: '#60a5fa', bg: 'rgba(96,165,250,0.07)', border: 'rgba(96,165,250,0.2)', pct: 80, sub: '3 en retard' },
            { label: 'TRS ligne 1', val: `${Math.floor(trs / 10)}.${trs % 10}%`, color: '#34d399', bg: 'rgba(52,211,153,0.07)', border: 'rgba(52,211,153,0.2)', pct: trs / 10, sub: '↑ vs S27' },
          ].map((k, i) => (
            <div key={i} style={{ borderRadius: 10, padding: '11px 12px', background: k.bg, border: `1px solid ${k.border}`, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 9, color: '#334155', letterSpacing: '0.06em', textTransform: 'uppercase' }}>{k.label}</span>
                <DonutRing pct={k.pct} color={k.color} size={30} strokeW={3} delay={600 + i * 150} />
              </div>
              <div style={{ fontFamily: 'Syne, sans-serif', fontSize: 20, fontWeight: 800, color: k.color, lineHeight: 1 }}>{k.val}</div>
              <div style={{ fontSize: 9, color: '#475569' }}>{k.sub}</div>
            </div>
          ))}
        </div>

        {/* Bar chart */}
        <div style={{ background: 'rgba(255,255,255,0.018)', borderRadius: 10, border: '1px solid rgba(255,255,255,0.055)', padding: '10px 12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span style={{ fontSize: 9, color: '#334155', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Production unités — S17 à S28</span>
            <span style={{ fontSize: 9, fontFamily: 'monospace', color: '#ea8214', fontWeight: 700 }}>710 u. cette semaine</span>
          </div>
          <div style={{ height: 72 }}>
            <BarChart values={barData} delay={350} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
            {['S17','','','S20','','','S23','','','S26','','S28'].map((l, i) => (
              <div key={i} style={{ flex: 1, fontSize: 7, color: '#1e293b', textAlign: 'center' }}>{l}</div>
            ))}
          </div>
        </div>

        {/* Two mini charts side by side */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {/* TRS chart */}
          <div style={{ background: 'rgba(255,255,255,0.018)', borderRadius: 10, border: '1px solid rgba(255,255,255,0.055)', padding: '10px 12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span style={{ fontSize: 9, color: '#334155', letterSpacing: '0.06em', textTransform: 'uppercase' }}>TRS (%)</span>
              <span style={{ fontSize: 9, fontFamily: 'monospace', color: '#34d399', fontWeight: 700 }}>94.2%</span>
            </div>
            <LineChart values={trsData} color="#34d399" id="trs" h={52} delay={500} />
          </div>
          {/* Stock chart */}
          <div style={{ background: 'rgba(255,255,255,0.018)', borderRadius: 10, border: '1px solid rgba(255,255,255,0.055)', padding: '10px 12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span style={{ fontSize: 9, color: '#334155', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Taux qualité (%)</span>
              <span style={{ fontSize: 9, fontFamily: 'monospace', color: '#60a5fa', fontWeight: 700 }}>94%</span>
            </div>
            <LineChart values={stockData} color="#60a5fa" id="qual" h={52} delay={700} />
          </div>
        </div>

        {/* OF table */}
        <div style={{ borderRadius: 10, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.055)' }}>
          {[
            { ref: 'OF-2026-00041', art: 'JANTE-17-N', qty: '200', statut: 'En cours', dot: '#60a5fa', badge: 'rgba(96,165,250,0.12)', bc: '#60a5fa', pct: 62 },
            { ref: 'OF-2026-00040', art: 'JANTE-15-A', qty: '150', statut: 'Lancé',    dot: '#34d399', badge: 'rgba(52,211,153,0.12)', bc: '#34d399', pct: 100 },
            { ref: 'OF-2026-00039', art: 'JANTE-17-N', qty: '180', statut: 'Terminé',  dot: '#475569', badge: 'rgba(71,85,105,0.2)', bc: '#64748b', pct: 100 },
          ].map((r, i) => (
            <div key={i} style={{
              display: 'flex', alignItems: 'center', padding: '8px 12px', gap: 8,
              borderBottom: i < 2 ? '1px solid rgba(255,255,255,0.04)' : 'none',
              background: i === 0 ? 'rgba(96,165,250,0.03)' : 'transparent',
            }}>
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: r.dot, flexShrink: 0 }} />
              <span style={{ fontSize: 10, color: '#64748b', fontFamily: 'monospace', flex: 1, whiteSpace: 'nowrap' }}>{r.ref}</span>
              <span style={{ fontSize: 10, color: '#94a3b8', flex: 1 }}>{r.art}</span>
              {/* mini progress bar */}
              <div style={{ width: 40, height: 3, background: 'rgba(255,255,255,0.06)', borderRadius: 2, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${r.pct}%`, background: r.dot, borderRadius: 2 }} />
              </div>
              <span style={{ fontSize: 9, color: '#475569', fontFamily: 'monospace', width: 28, textAlign: 'right' }}>×{r.qty}</span>
              <span style={{ padding: '2px 7px', borderRadius: 100, fontSize: 9, fontWeight: 700, background: r.badge, color: r.bc, whiteSpace: 'nowrap' }}>{r.statut}</span>
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════
   STYLES
══════════════════════════════════════════════════════ */
const css = `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=Inter:wght@300;400;500;600&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  .gp-root {
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
    background: #080b0f; color: #e2e8f0;
    min-height: 100vh; overflow-x: hidden;
  }
  .syne { font-family: 'Syne', sans-serif; }

  /* ── Background ── */
  .bg-radial {
    position: fixed; inset: 0; pointer-events: none; z-index: 0;
    background:
      radial-gradient(ellipse 80% 50% at 55% -5%, rgba(234,130,20,0.11) 0%, transparent 55%),
      radial-gradient(ellipse 55% 45% at 10% 90%, rgba(96,165,250,0.05) 0%, transparent 55%);
  }
  .grid-overlay {
    position: fixed; inset: 0; pointer-events: none; z-index: 0;
    background-image:
      linear-gradient(rgba(255,255,255,0.016) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255,255,255,0.016) 1px, transparent 1px);
    background-size: 72px 72px;
    -webkit-mask-image: radial-gradient(ellipse 75% 55% at 50% 0%, black 0%, transparent 100%);
    mask-image: radial-gradient(ellipse 75% 55% at 50% 0%, black 0%, transparent 100%);
  }
  .glow-blob {
    position: fixed; width: 720px; height: 720px; border-radius: 50%;
    background: radial-gradient(circle, rgba(234,130,20,0.13) 0%, transparent 68%);
    top: -150px; right: -180px; pointer-events: none; z-index: 0;
    animation: gblob 9s ease-in-out infinite;
  }
  .glow-blob-2 {
    position: fixed; width: 500px; height: 500px; border-radius: 50%;
    background: radial-gradient(circle, rgba(96,165,250,0.06) 0%, transparent 70%);
    bottom: -80px; left: -80px; pointer-events: none; z-index: 0;
    animation: gblob2 12s ease-in-out infinite;
  }
  @keyframes gblob  { 0%,100%{transform:translate(0,0) scale(1)}    50%{transform:translate(-35px,50px) scale(1.06)} }
  @keyframes gblob2 { 0%,100%{transform:translate(0,0) scale(1)}    50%{transform:translate(30px,-25px) scale(1.04)} }

  /* ── Nav ── */
  .nav {
    position: sticky; top: 0; z-index: 50;
    background: rgba(8,11,15,0.82); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
    border-bottom: 1px solid rgba(255,255,255,0.055);
  }
  .nav-inner { max-width: 1200px; margin: 0 auto; padding: 0 32px; height: 68px; display: flex; align-items: center; justify-content: space-between; gap: 16px; }
  .nav-logo { display: flex; align-items: center; gap: 10px; }
  .nav-icon {
    width: 38px; height: 38px; border-radius: 10px; flex-shrink: 0;
    background: linear-gradient(135deg,#ea8214,#f59332);
    display: flex; align-items: center; justify-content: center;
    box-shadow: 0 0 24px rgba(234,130,20,0.4);
  }
  .nav-links { display: flex; align-items: center; gap: 28px; }
  .nav-link { font-size: 14px; color: #4a5568; text-decoration: none; transition: color 0.2s; font-weight: 450; }
  .nav-link:hover { color: #e2e8f0; }

  /* ── Buttons ── */
  .btn-p {
    display: inline-flex; align-items: center; justify-content: center; gap: 8px;
    background: linear-gradient(135deg,#ea8214,#f59332); color: #080b0f;
    font-family: 'Syne', sans-serif; font-weight: 800; font-size: 14px; letter-spacing: 0.02em;
    padding: 12px 26px; border-radius: 9px; border: none; cursor: pointer; transition: all 0.2s;
    box-shadow: 0 4px 20px rgba(234,130,20,0.3); white-space: nowrap;
  }
  .btn-p:hover { transform: translateY(-2px); box-shadow: 0 10px 32px rgba(234,130,20,0.44); filter: brightness(1.07); }
  .btn-p:active { transform: translateY(0); }
  .btn-p-lg { padding: 16px 38px; font-size: 16px; border-radius: 10px; }
  .btn-g {
    display: inline-flex; align-items: center; justify-content: center; gap: 8px;
    background: rgba(255,255,255,0.04); color: #64748b; font-size: 14px; font-weight: 500;
    padding: 12px 24px; border-radius: 9px; border: 1px solid rgba(255,255,255,0.08);
    cursor: pointer; transition: all 0.2s; white-space: nowrap;
  }
  .btn-g:hover { background: rgba(255,255,255,0.08); color: #e2e8f0; border-color: rgba(255,255,255,0.15); }

  /* ── Badge ── */
  .badge {
    display: inline-flex; align-items: center; gap: 7px;
    background: rgba(234,130,20,0.1); border: 1px solid rgba(234,130,20,0.28);
    color: #ea8214; font-size: 11px; font-weight: 600;
    letter-spacing: 0.1em; text-transform: uppercase; padding: 5px 13px; border-radius: 100px;
  }
  .badge-dot { width: 6px; height: 6px; border-radius: 50%; background: #ea8214; animation: bdot 2s ease-in-out infinite; }
  @keyframes bdot { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.45;transform:scale(0.8)} }

  /* ── Hero ── */
  .hero { max-width: 1200px; margin: 0 auto; padding: 96px 32px 80px; display: grid; grid-template-columns: 1fr 1fr; gap: 72px; align-items: center; position: relative; z-index: 1; }
  .hero-h1 { font-family: 'Syne', sans-serif; font-size: clamp(42px,5.5vw,70px); font-weight: 800; line-height: 1.04; letter-spacing: -0.035em; color: #fff; margin-bottom: 24px; }
  .hero-h1 .ul { display: inline; position: relative; color: #ea8214; }
  .hero-h1 .ul::after { content: ''; position: absolute; left: 0; bottom: -4px; width: 100%; height: 3px; background: linear-gradient(90deg,#ea8214,#f59332,transparent); border-radius: 2px; }
  .hero-sub { font-size: 17px; color: #4a5568; line-height: 1.78; max-width: 460px; margin-bottom: 40px; }
  .hero-cta { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
  .hero-note { font-size: 12px; color: '#334155'; display: flex; align-items: center; gap: 6px; }
  .accent { color: #ea8214; }

  /* ── Ticker ── */
  .ticker { border-top: 1px solid rgba(255,255,255,0.05); border-bottom: 1px solid rgba(255,255,255,0.05); overflow: hidden; background: rgba(234,130,20,0.02); position: relative; z-index: 1; }
  .ticker-track { display: flex; animation: tick 32s linear infinite; width: max-content; }
  @keyframes tick { from{transform:translateX(0)} to{transform:translateX(-50%)} }
  .ticker-item { display: inline-flex; align-items: center; gap: 20px; padding: 13px 28px; font-size: 11px; color: '#334155'; white-space: nowrap; letter-spacing: 0.08em; text-transform: uppercase; font-weight: 500; }
  .ticker-dia { color: #ea8214; font-size: 10px; }

  /* ── Stats strip ── */
  .stats-strip { background: rgba(255,255,255,0.01); border-top: 1px solid rgba(255,255,255,0.05); border-bottom: 1px solid rgba(255,255,255,0.05); position: relative; z-index: 1; }
  .stats-inner { max-width: 1200px; margin: 0 auto; padding: 0 32px; display: grid; grid-template-columns: repeat(4,1fr); }
  .stat-item { padding: 44px 32px; position: relative; }
  .stat-item:not(:last-child)::after { content: ''; position: absolute; right: 0; top: 28%; height: 44%; width: 1px; background: rgba(255,255,255,0.07); }
  .stat-val { font-family: 'Syne', sans-serif; font-size: 40px; font-weight: 800; line-height: 1; margin-bottom: 8px; background: linear-gradient(135deg,#ea8214,#f59332); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; }
  .stat-lbl { font-size: 13px; color: #4a5568; line-height: 1.55; }

  /* ── Section util ── */
  .w { max-width: 1200px; margin: 0 auto; padding: 0 32px; position: relative; z-index: 1; }
  .s-lbl { font-size: 11px; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; color: #ea8214; margin-bottom: 12px; }
  .s-ttl { font-family: 'Syne', sans-serif; font-size: clamp(26px,3.5vw,40px); font-weight: 800; color: #fff; line-height: 1.12; letter-spacing: -0.025em; }
  .s-sub { font-size: 16px; color: #4a5568; line-height: 1.75; max-width: 500px; margin-top: 12px; }

  /* ── Features ── */
  .feat-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 64px; align-items: start; }
  .feat-item { display: flex; align-items: flex-start; gap: 12px; padding: 10px 0; border-bottom: 1px solid rgba(255,255,255,0.04); }
  .feat-icon { width: 22px; height: 22px; border-radius: 6px; background: rgba(234,130,20,0.1); border: 1px solid rgba(234,130,20,0.22); display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 2px; }

  /* ── Module cards ── */
  .mods-grid { display: grid; grid-template-columns: repeat(3,1fr); gap: 18px; }
  .mod-card {
    background: rgba(255,255,255,0.02); border: 1px solid rgba(255,255,255,0.065);
    border-radius: 16px; padding: 28px; transition: all 0.28s cubic-bezier(0.4,0,0.2,1);
    cursor: default; position: relative; overflow: hidden;
  }
  .mod-card::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 1px; background: linear-gradient(90deg, transparent, rgba(234,130,20,0.4), transparent); opacity: 0; transition: opacity 0.28s; }
  .mod-card::after { content: ''; position: absolute; inset: 0; border-radius: 16px; background: linear-gradient(135deg,rgba(234,130,20,0.05),transparent 60%); opacity: 0; transition: opacity 0.28s; pointer-events: none; }
  .mod-card:hover { border-color: rgba(234,130,20,0.25); transform: translateY(-5px); box-shadow: 0 24px 52px rgba(0,0,0,0.4); }
  .mod-card:hover::before, .mod-card:hover::after { opacity: 1; }
  .mod-num { font-family: 'Syne', sans-serif; font-size: 10px; font-weight: 800; letter-spacing: 0.12em; color: rgba(234,130,20,0.3); text-transform: uppercase; margin-bottom: 16px; }
  .mod-icon-box { width: 48px; height: 48px; border-radius: 13px; display: flex; align-items: center; justify-content: center; margin-bottom: 16px; }
  .mod-title { font-family: 'Syne', sans-serif; font-size: 16px; font-weight: 700; color: #e2e8f0; margin-bottom: 8px; letter-spacing: -0.01em; }
  .mod-desc { font-size: 13.5px; color: #4a5568; line-height: 1.65; }

  /* ── Steps ── */
  .steps-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 0; position: relative; }
  .steps-grid::before { content: ''; position: absolute; top: 22px; left: calc(16.7% + 22px); right: calc(16.7% + 22px); height: 1px; background: linear-gradient(90deg,rgba(234,130,20,0.35),rgba(234,130,20,0.15),rgba(234,130,20,0.35)); }
  .step-card { text-align: center; padding: 0 24px; }
  .step-n { width: 44px; height: 44px; border-radius: 50%; background: rgba(234,130,20,0.1); border: 1px solid rgba(234,130,20,0.3); display: flex; align-items: center; justify-content: center; font-family: 'Syne', sans-serif; font-size: 16px; font-weight: 800; color: #ea8214; margin: 0 auto 20px; position: relative; z-index: 1; }
  .step-ttl { font-family: 'Syne', sans-serif; font-size: 16px; font-weight: 700; color: #e2e8f0; margin-bottom: 8px; }
  .step-desc { font-size: 14px; color: #4a5568; line-height: 1.65; }

  /* ── Tech pills ── */
  .tech-list { display: flex; flex-wrap: wrap; gap: 8px; }
  .tech-pill { display: inline-flex; align-items: center; gap: 6px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.07); border-radius: 7px; padding: 7px 14px; font-size: 13px; color: '#64748b'; font-weight: 500; transition: all 0.2s; }
  .tech-pill:hover { border-color: rgba(255,255,255,0.14); color: #94a3b8; }

  /* ── CTA ── */
  .cta-box { background: linear-gradient(135deg,rgba(234,130,20,0.1),rgba(234,130,20,0.04) 60%,rgba(96,165,250,0.03)); border: 1px solid rgba(234,130,20,0.18); border-radius: 22px; padding: 72px 56px; text-align: center; position: relative; overflow: hidden; }
  .cta-box::before { content: ''; position: absolute; top: -100px; left: 50%; transform: translateX(-50%); width: 500px; height: 500px; border-radius: 50%; background: rgba(234,130,20,0.05); pointer-events: none; }
  .cta-h2 { font-family: 'Syne', sans-serif; font-size: clamp(28px,4vw,48px); font-weight: 800; color: #fff; letter-spacing: -0.03em; margin-bottom: 16px; }
  .cta-sub { font-size: 17px; color: #4a5568; max-width: 460px; margin: 0 auto 40px; line-height: 1.7; }
  .cta-row { display: flex; align-items: center; justify-content: center; gap: 14px; flex-wrap: wrap; }

  /* ── Footer ── */
  .footer { border-top: 1px solid rgba(255,255,255,0.05); background: rgba(0,0,0,0.28); position: relative; z-index: 1; }
  .footer-inner { max-width: 1200px; margin: 0 auto; padding: 52px 32px 40px; display: grid; grid-template-columns: 1.4fr 1fr 1fr 1fr; gap: 40px; }
  .footer-bot { max-width: 1200px; margin: 0 auto; padding: 20px 32px; border-top: 1px solid rgba(255,255,255,0.045); display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap; }
  .f-col-title { font-size: 11px; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: '#475569'; margin-bottom: 18px; }
  .f-link { display: block; font-size: 13px; color: '#334155'; margin-bottom: 10px; text-decoration: none; transition: color 0.2s; }
  .f-link:hover { color: #94a3b8; }

  /* ── Dividers ── */
  .hr { border: none; height: 1px; background: linear-gradient(90deg, transparent, rgba(255,255,255,0.06), transparent); margin: 0; }

  /* ── Fade up ── */
  .fu { opacity: 0; transform: translateY(22px); animation: fu 0.75s cubic-bezier(0.22,1,0.36,1) forwards; }
  .d1{animation-delay:.05s}.d2{animation-delay:.15s}.d3{animation-delay:.25s}
  .d4{animation-delay:.35s}.d5{animation-delay:.45s}.d6{animation-delay:.55s}
  @keyframes fu { to { opacity:1; transform:translateY(0); } }

  /* ── RESPONSIVE ── */
  @media(max-width:1024px){
    .hero{grid-template-columns:1fr;gap:52px;padding:72px 24px 56px}
    .feat-grid{grid-template-columns:1fr;gap:48px}
    .mods-grid{grid-template-columns:1fr 1fr}
    .footer-inner{grid-template-columns:1fr 1fr;gap:32px}
    .stats-inner{padding:0 24px}
  }
  @media(max-width:768px){
    .nav-inner{padding:0 20px}
    .nav-links{display:none}
    .hero{padding:52px 20px 44px}
    .w{padding:0 20px}
    .stats-inner{grid-template-columns:1fr 1fr;padding:0 20px}
    .stat-item:nth-child(2)::after{display:none}
    .stat-item{padding:32px 20px}
    .stat-val{font-size:32px}
    .mods-grid{grid-template-columns:1fr}
    .steps-grid{grid-template-columns:1fr;gap:32px}
    .steps-grid::before{display:none}
    .cta-box{padding:44px 24px}
    .footer-inner{grid-template-columns:1fr 1fr;padding:36px 20px 28px}
    .footer-bot{padding:16px 20px;flex-direction:column;text-align:center;gap:8px}
  }
  @media(max-width:520px){
    .hero-cta{flex-direction:column;align-items:stretch}
    .stats-inner{grid-template-columns:1fr}
    .stat-item::after{display:none!important}
    .footer-inner{grid-template-columns:1fr}
    .cta-row{flex-direction:column;align-items:stretch}
  }
`;

/* ══════════════════════════════════════════════════════
   DATA
══════════════════════════════════════════════════════ */
const tickerItems = [
  'Ordres de fabrication','Gestion des stocks','Suivi temps réel',
  'Tableaux de bord','Traçabilité lot','Planification MRP',
  'Contrôle qualité','Analyse TRS / OEE','CBN automatique',
  'Comptabilité industrielle',
];

const statItems = [
  { value: '+35%', label: 'Gain de productivité\nmoyen constaté' },
  { value: '–28%', label: 'Réduction du\ntaux de rebut' },
  { value: '<2s',  label: 'Temps de réponse\nde l\'interface' },
  { value: 'ISO',  label: 'Traçabilité\nconforme 9001' },
];

const features = [
  'Ordres de fabrication — cycle complet lancement → clôture',
  'Nomenclatures (BOM) multi-niveaux avec taux de rebut',
  'Planification complète : PIC / PDP / CBN',
  'Calcul des besoins nets avec stock de sécurité et LOT',
  'Gestion stocks matières, en-cours et produits finis',
  'Réceptions fournisseurs et livraisons clients intégrées',
  'Comptabilité en partie double (plan comptable 4 chiffres)',
  'Export CSV, rapports et tableaux de bord KPI',
];

const modules = [
  { icon: <FiPackage size={20}/>, color: '#ea8214', title: 'Ordres de fabrication', desc: 'Lancez, suivez et clôturez vos OF du premier lancement jusqu\'à la livraison finale.', num: '01' },
  { icon: <FiLayers size={20}/>, color: '#60a5fa', title: 'Stocks & Nomenclatures', desc: 'Matières premières, en-cours et produits finis avec BOM multi-niveaux.', num: '02' },
  { icon: <FiBarChart2 size={20}/>, color: '#34d399', title: 'PIC / PDP / CBN', desc: 'Planification industrielle : plan industriel, directeur et calcul des besoins nets.', num: '03' },
  { icon: <FiClipboard size={20}/>, color: '#c084fc', title: 'Contrôle qualité', desc: 'Non-conformités, rebuts et actions correctives directement dans l\'OF.', num: '04' },
  { icon: <FiTruck size={20}/>, color: '#f472b6', title: 'Achats & Livraisons', desc: 'OA fournisseurs, réceptions et livraisons clients reliés au stock en temps réel.', num: '05' },
  { icon: <FiPieChart size={20}/>, color: '#fbbf24', title: 'Reporting & KPIs', desc: 'TRS, OEE, analyse des écarts, tableaux exportables CSV.', num: '06' },
];

const steps = [
  { num: '1', title: 'Connectez-vous', desc: 'Authentification Keycloak sécurisée. Droits gérés par rôle (admin, chef prod, opérateur).' },
  { num: '2', title: 'Configurez', desc: 'Articles, nomenclatures, gammes, ressources — paramétrage guidé en quelques minutes.' },
  { num: '3', title: 'Pilotez', desc: 'Lancez vos OF, suivez les stocks et analysez les performances depuis un seul écran.' },
];

const tech = [
  { e: '⚛', l: 'React 18' }, { e: '🟢', l: 'Node.js' }, { e: '🍃', l: 'MongoDB' },
  { e: '🔑', l: 'Keycloak' }, { e: '🐳', l: 'Docker' }, { e: '⚡', l: 'REST API' },
];

/* ══════════════════════════════════════════════════════
   PAGE
══════════════════════════════════════════════════════ */
export const Public = () => {
  const { keycloak } = useKeycloak();
  const login = () => keycloak.login({ redirectUri: window.location.origin + '/home' });

  return (
    <div className="gp-root">
      <style>{css}</style>
      <div className="bg-radial" />
      <div className="grid-overlay" />
      <div className="glow-blob" />
      <div className="glow-blob-2" />

      {/* ── NAV ── */}
      <nav className="nav">
        <div className="nav-inner">
          <div className="nav-logo">
            <div className="nav-icon">
              <FiSettings color="#080b0f" size={18} strokeWidth={2.5} />
            </div>
            <span className="syne" style={{ fontSize: 18, fontWeight: 800, color: '#fff', letterSpacing: '-0.01em' }}>GP</span>
            <span style={{ color: 'rgba(255,255,255,0.15)', margin: '0 6px' }}>|</span>
            <span style={{ fontSize: 13, color: '#4a5568', fontWeight: 300 }}>Gestion de Production</span>
          </div>
          <div className="nav-links">
            <a className="nav-link" href="#modules">Modules</a>
            <a className="nav-link" href="#fonctionnalites">Fonctionnalités</a>
            <a className="nav-link" href="#etapes">Comment ça marche</a>
          </div>
          <button className="btn-p" style={{ padding: '9px 22px', fontSize: 13 }} onClick={login}>Se connecter</button>
        </div>
      </nav>

      {/* ── HERO ── */}
      <section className="hero">
        <div>
          <div className="badge fu d1" style={{ marginBottom: 24 }}>
            <span className="badge-dot" />
            Industrie 4.0 — Production intelligente
          </div>
          <h1 className="hero-h1 fu d2">
            Maîtrisez votre<br />
            <span className="ul accent">production</span><br />
            de bout en bout.
          </h1>
          <p className="hero-sub fu d3">
            Pilotez vos lignes, gérez vos stocks et analysez vos performances industrielles depuis une seule plateforme connectée et sécurisée.
          </p>
          <div className="hero-cta fu d4">
            <button className="btn-p" onClick={login}>
              Accéder à la plateforme <FiArrowRight size={15} />
            </button>
            <span style={{ fontSize: 12, color: '#334155', display: 'flex', alignItems: 'center', gap: 6 }}>
              <FiShield size={13} color="#334155" /> Authentification Keycloak
            </span>
          </div>
        </div>

        <div className="fu d3">
          <DashMock />
        </div>
      </section>

      {/* ── TICKER ── */}
      <div className="ticker">
        <div className="ticker-track">
          {[...tickerItems, ...tickerItems].map((it, i) => (
            <span key={i} className="ticker-item" style={{ color: '#334155' }}>
              <span className="ticker-dia">◆</span>{it}
            </span>
          ))}
        </div>
      </div>

      {/* ── STATS ── */}
      <div className="stats-strip">
        <div className="stats-inner">
          {statItems.map((s, i) => (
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
          <div className="feat-grid">
            <div>
              <p className="s-lbl">Fonctionnalités</p>
              <h2 className="s-ttl">Tout ce dont votre<br />atelier a besoin</h2>
              <p className="s-sub">Suite complète pensée pour les industriels — de la planification à l'analyse, en passant par la traçabilité.</p>
              <ul style={{ listStyle: 'none', padding: 0, marginTop: 36 }}>
                {features.map((f, i) => (
                  <li key={i} className="feat-item">
                    <div className="feat-icon"><FiCheck size={11} color="#ea8214" strokeWidth={2.5} /></div>
                    <span style={{ fontSize: 14.5, color: '#64748b', lineHeight: 1.6 }}>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="s-lbl">Stack technique</p>
              <h2 className="s-ttl">Construit sur des technologies modernes</h2>
              <p className="s-sub">Architecture REST, base NoSQL, SSO — conçu pour la scalabilité et la fiabilité.</p>

              <div className="tech-list" style={{ marginTop: 32 }}>
                {tech.map((t, i) => (
                  <span key={i} className="tech-pill" style={{ color: '#64748b' }}>
                    {t.e} {t.l}
                  </span>
                ))}
              </div>

              <div style={{ marginTop: 32, background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 14, padding: '20px 24px' }}>
                <p style={{ fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#334155', marginBottom: 18 }}>Flux de données intégré</p>
                {[
                  { from: 'Commande client', arrow: '→', to: 'PDP → CBN', color: '#ea8214' },
                  { from: 'CBN calculé', arrow: '→', to: 'OF + OA générés', color: '#60a5fa' },
                  { from: 'Réception OA', arrow: '→', to: 'Stock ↑ + Écriture comptable', color: '#34d399' },
                  { from: 'Livraison client', arrow: '→', to: 'Stock ↓ + Écriture vente', color: '#c084fc' },
                ].map((r, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: i < 3 ? 12 : 0 }}>
                    <span style={{ fontSize: 12, color: '#475569', flex: 1, textAlign: 'right' }}>{r.from}</span>
                    <span style={{ color: r.color, fontSize: 16, fontWeight: 700 }}>{r.arrow}</span>
                    <span style={{ fontSize: 12, color: '#64748b', flex: 1 }}>{r.to}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="hr" />

      {/* ── MODULES ── */}
      <section id="modules" style={{ padding: '96px 0', position: 'relative', zIndex: 1 }}>
        <div className="w">
          <div style={{ textAlign: 'center', marginBottom: 60 }}>
            <p className="s-lbl">Modules</p>
            <h2 className="s-ttl" style={{ margin: '0 auto', maxWidth: 480 }}>Six modules intégrés,<br />une seule plateforme</h2>
          </div>
          <div className="mods-grid">
            {modules.map((m, i) => (
              <div key={i} className={`mod-card fu d${Math.min(i + 1, 6)}`}>
                <div className="mod-num">MODULE {m.num}</div>
                <div className="mod-icon-box" style={{ background: `${m.color}12`, border: `1px solid ${m.color}25`, color: m.color }}>
                  {m.icon}
                </div>
                <div className="mod-title">{m.title}</div>
                <p className="mod-desc">{m.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="hr" />

      {/* ── STEPS ── */}
      <section id="etapes" style={{ padding: '96px 0', position: 'relative', zIndex: 1 }}>
        <div className="w">
          <div style={{ textAlign: 'center', marginBottom: 60 }}>
            <p className="s-lbl">Comment ça marche</p>
            <h2 className="s-ttl" style={{ margin: '0 auto', maxWidth: 400 }}>Opérationnel en trois étapes</h2>
          </div>
          <div className="steps-grid">
            {steps.map((s, i) => (
              <div key={i} className="step-card">
                <div className="step-n">{s.num}</div>
                <div className="step-ttl">{s.title}</div>
                <p className="step-desc">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="hr" />

      {/* ── CTA ── */}
      <section style={{ padding: '80px 0', position: 'relative', zIndex: 1 }}>
        <div className="w">
          <div className="cta-box">
            <div style={{ position: 'relative', zIndex: 1 }}>
              <div className="badge" style={{ marginBottom: 24 }}>
                <FiZap size={11} /> Prêt à démarrer
              </div>
              <h2 className="cta-h2">Prêt à optimiser votre atelier ?</h2>
              <p className="cta-sub">Connectez-vous et commencez à piloter votre production en temps réel dès aujourd'hui.</p>
              <div className="cta-row">
                <button className="btn-p btn-p-lg" onClick={login}>
                  Accéder maintenant <FiArrowRight size={16} />
                </button>
                <span style={{ fontSize: 13, color: '#334155', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <FiShield size={13} color="#334155" /> Authentification sécurisée
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="footer">
        <div className="footer-inner">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: 'linear-gradient(135deg,#ea8214,#f59332)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <FiSettings color="#080b0f" size={14} />
              </div>
              <span className="syne" style={{ fontSize: 16, fontWeight: 800, color: '#fff' }}>GP</span>
            </div>
            <p style={{ fontSize: 13, color: '#334155', lineHeight: 1.7, maxWidth: 200 }}>
              Système de gestion de production industrielle intégré.
            </p>
          </div>
          {[
            { title: 'Modules', links: ['Ordres de fabrication','Stocks & Nomenclatures','PDP / CBN / PIC','Contrôle qualité','Comptabilité'] },
            { title: 'Planification', links: ['Plan industriel (PIC)','Plan directeur (PDP)','Calcul besoins (CBN)','Ordres d\'achat','Suivi réceptions'] },
            { title: 'Technique', links: ['API REST','Keycloak SSO','Docker','MongoDB Atlas','React 18'] },
          ].map((col, i) => (
            <div key={i}>
              <div className="f-col-title" style={{ color: '#475569' }}>{col.title}</div>
              {col.links.map(l => <span key={l} className="f-link" style={{ color: '#334155' }}>{l}</span>)}
            </div>
          ))}
        </div>
        <div className="footer-bot">
          <p style={{ fontSize: 12, color: '#1e293b', margin: 0 }}>© 2026 GP — Système de Gestion de Production Industrielle</p>
          <p style={{ fontSize: 12, color: '#1e293b', margin: 0 }}>Projet S4 — École d'ingénieurs</p>
        </div>
      </footer>
    </div>
  );
};
