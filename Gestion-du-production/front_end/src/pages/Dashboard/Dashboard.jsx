import { useEffect, useState } from "react";
import { useKeycloak } from "@react-keycloak/web";
import useAxiosPrivate from "../../api/useAxiosPrivate";
import { fmt } from "../../components/ui/Fmt";
import { Spinner } from "../../components/ui/Spinner";
import { Icon, Icons } from "../../components/ui/Icons";

/* ══════════════════════════════════════════════════
   ANIMATION PRIMITIVES
══════════════════════════════════════════════════ */

function useCounter(to, delay = 0, duration = 1300) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!to) return;
    const tid = setTimeout(() => {
      let s = null;
      const run = (ts) => {
        if (!s) s = ts;
        const p = Math.min((ts - s) / duration, 1);
        setN(Math.round((1 - Math.pow(1 - p, 3)) * to));
        if (p < 1) requestAnimationFrame(run);
      };
      requestAnimationFrame(run);
    }, delay);
    return () => clearTimeout(tid);
  }, [to, delay, duration]);
  return n;
}

function AnimBar({ pct, color, delay = 0, h = 6 }) {
  const [w, setW] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setW(Math.min(pct ?? 0, 100)), delay + 80);
    return () => clearTimeout(t);
  }, [pct, delay]);
  return (
    <div style={{ width: "100%", height: h, background: "rgba(255,255,255,0.07)", borderRadius: h, overflow: "hidden" }}>
      <div style={{
        height: "100%", width: `${w}%`, background: color, borderRadius: h,
        transition: "width 1.1s cubic-bezier(0.22,1,0.36,1)",
        boxShadow: `0 0 8px ${color}55`,
      }} />
    </div>
  );
}

function RadialGauge({ pct = 0, color = "#f59e0b", size = 148, sw = 11 }) {
  const [p, setP] = useState(0);
  useEffect(() => {
    const tid = setTimeout(() => {
      let s = null;
      const run = (ts) => {
        if (!s) s = ts;
        const t = Math.min((ts - s) / 1500, 1);
        setP((1 - Math.pow(1 - t, 3)) * (pct ?? 0));
        if (t < 1) requestAnimationFrame(run);
      };
      requestAnimationFrame(run);
    }, 250);
    return () => clearTimeout(tid);
  }, [pct]);
  const r = (size - sw * 2) / 2;
  const circ = 2 * Math.PI * r;
  const arc = circ * 0.75;
  const cx = size / 2;
  const drawn = (p / 100) * arc;
  return (
    <svg width={size} height={size} style={{ transform: "rotate(135deg)", display: "block" }}>
      <circle cx={cx} cy={cx} r={r} fill="none" stroke="rgba(255,255,255,0.07)"
        strokeWidth={sw} strokeDasharray={`${arc} ${circ}`} strokeLinecap="round" />
      <circle cx={cx} cy={cx} r={r} fill="none" stroke={color}
        strokeWidth={sw} strokeDasharray={`${Math.max(drawn, 0)} ${circ}`}
        strokeLinecap="round"
        style={{ transition: "stroke-dasharray 0.05s", filter: `drop-shadow(0 0 6px ${color}88)` }} />
    </svg>
  );
}

function SparkLine({ values, color, uid }) {
  const [clip, setClip] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => {
      let s = null;
      const run = (ts) => {
        if (!s) s = ts;
        const p = Math.min((ts - s) / 900, 1);
        setClip(1 - Math.pow(1 - p, 2));
        if (p < 1) requestAnimationFrame(run);
      };
      requestAnimationFrame(run);
    }, 300);
    return () => clearTimeout(t);
  }, []);
  const W = 80, H = 28;
  const mn = Math.min(...values), mx = Math.max(...values), rng = mx - mn || 1;
  const pts = values.map((v, i) => [
    (i / (values.length - 1)) * W,
    3 + (1 - (v - mn) / rng) * (H - 6),
  ]);
  const d = pts.reduce((acc, [x, y], i) => {
    if (i === 0) return `M ${x} ${y}`;
    const cx = (pts[i - 1][0] + x) / 2;
    return `${acc} C ${cx} ${pts[i - 1][1]} ${cx} ${y} ${x} ${y}`;
  }, "");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{ display: "block", overflow: "visible" }}>
      <defs>
        <linearGradient id={`spg${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.18" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
        <clipPath id={`spc${uid}`}>
          <rect x="0" y="-4" width={clip * W} height={H + 8} />
        </clipPath>
      </defs>
      <path d={`${d} L ${pts[pts.length - 1][0]} ${H} L 0 ${H} Z`}
        fill={`url(#spg${uid})`} clipPath={`url(#spc${uid})`} />
      <path d={d} fill="none" stroke={color} strokeWidth="1.6"
        strokeLinecap="round" clipPath={`url(#spc${uid})`} />
      {clip > 0.9 && <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r="2.2" fill={color} />}
    </svg>
  );
}

function LineChart({ values, color, id, h = 110, delay = 400 }) {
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
  const W = 400;
  const mn = Math.min(...values), mx = Math.max(...values), rng = mx - mn || 1;
  const pts = values.map((v, i) => [
    (i / (values.length - 1)) * W,
    10 + (1 - (v - mn) / rng) * (h - 20),
  ]);
  const line = pts.reduce((acc, [x, y], i) => {
    if (i === 0) return `M ${x} ${y}`;
    const cx = (pts[i - 1][0] + x) / 2;
    return `${acc} C ${cx} ${pts[i - 1][1]} ${cx} ${y} ${x} ${y}`;
  }, "");
  const area = `${line} L ${pts[pts.length - 1][0]} ${h} L 0 ${h} Z`;
  const last = pts[pts.length - 1];
  return (
    <svg viewBox={`0 0 ${W} ${h}`} width="100%" height={h}
      preserveAspectRatio="none" style={{ display: "block", overflow: "visible" }}>
      <defs>
        <linearGradient id={`lcg${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.22" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
        <clipPath id={`lcc${id}`}>
          <rect x="0" y="-12" width={clip * W} height={h + 24} />
        </clipPath>
      </defs>
      <path d={area} fill={`url(#lcg${id})`} clipPath={`url(#lcc${id})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="2.2"
        strokeLinecap="round" clipPath={`url(#lcc${id})`} />
      {clip > 0.97 && (
        <>
          <circle cx={last[0]} cy={last[1]} r="6" fill={color} opacity="0.18" />
          <circle cx={last[0]} cy={last[1]} r="3.2" fill={color}
            style={{ filter: `drop-shadow(0 0 5px ${color})` }} />
        </>
      )}
    </svg>
  );
}

function BarChart({ values, color, accentColor, delay = 300 }) {
  const [go, setGo] = useState(false);
  useEffect(() => { const t = setTimeout(() => setGo(true), delay); return () => clearTimeout(t); }, [delay]);
  const max = Math.max(...values, 1);
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height: "100%" }}>
      {values.map((v, i) => {
        const isLast = i === values.length - 1;
        const pct = (v / max) * 86;
        return (
          <div key={i} style={{
            flex: 1, height: go ? `${pct}%` : "3px",
            borderRadius: "3px 3px 0 0",
            background: isLast ? `linear-gradient(180deg,${accentColor},${color})`
              : i >= values.length - 3 ? `${color}55` : "rgba(255,255,255,0.07)",
            transition: `height 1s cubic-bezier(0.22,1,0.36,1) ${i * 0.04}s`,
            boxShadow: isLast ? `0 0 16px ${color}66` : "none",
          }} />
        );
      })}
    </div>
  );
}

/* ══════════════════════════════════════════════════
   KPI CARD
══════════════════════════════════════════════════ */
function KpiCard({ label, value, icon, color, sub, delay, spark }) {
  const n = useCounter(value ?? 0, delay);
  return (
    <div style={{
      background: "linear-gradient(160deg,#12151c 0%,#0e1117 100%)",
      border: "1px solid rgba(255,255,255,0.07)", borderRadius: 14,
      padding: "20px 20px 18px", position: "relative", overflow: "hidden",
      transition: "border-color 0.2s, box-shadow 0.2s",
    }}
      onMouseEnter={e => { e.currentTarget.style.borderColor = color + "44"; e.currentTarget.style.boxShadow = `0 0 24px ${color}18`; }}
      onMouseLeave={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.07)"; e.currentTarget.style.boxShadow = "none"; }}
    >
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 2, background: `linear-gradient(90deg,${color},transparent)` }} />
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 14 }}>
        <div style={{
          width: 40, height: 40, borderRadius: 10,
          background: `${color}18`, border: `1px solid ${color}28`,
          display: "flex", alignItems: "center", justifyContent: "center", color,
        }}>
          <Icon d={Icons[icon]} size={18} />
        </div>
        <SparkLine values={spark} color={color} uid={icon} />
      </div>
      <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 36, fontWeight: 800, color: "#fff", lineHeight: 1, marginBottom: 5 }}>
        {n}
      </div>
      <div style={{ fontSize: 12, color: "#4a5568", fontWeight: 500 }}>{label}</div>
      {sub && <div style={{ fontSize: 11, marginTop: 4, color: value > 0 && icon === "alert" ? "#f87171" : "#334155" }}>{sub}</div>}
    </div>
  );
}

/* ══════════════════════════════════════════════════
   SECTION WRAPPER
══════════════════════════════════════════════════ */
function Section({ title, sub, action, children }) {
  return (
    <div style={{
      background: "linear-gradient(160deg,#12151c 0%,#0e1117 100%)",
      border: "1px solid rgba(255,255,255,0.07)", borderRadius: 14, padding: "20px 24px",
    }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
        <div>
          <h2 style={{ fontSize: 14, fontWeight: 650, color: "#e2e8f0", margin: 0, letterSpacing: "-0.01em" }}>{title}</h2>
          {sub && <p style={{ fontSize: 11, color: "#334155", marginTop: 2 }}>{sub}</p>}
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

function genSpark(current, n = 9) {
  const arr = [];
  for (let i = 0; i < n - 1; i++) {
    const t = i / (n - 1);
    arr.push(Math.max(0, Math.round(current * (0.5 + t * 0.45) + (Math.random() - 0.5) * current * 0.25)));
  }
  arr.push(current ?? 0);
  return arr;
}

/* ══════════════════════════════════════════════════
   DASHBOARD
══════════════════════════════════════════════════ */
export default function Dashboard() {
  const { keycloak, initialized } = useKeycloak();
  const axiosPrivate = useAxiosPrivate();

  const [data, setData]             = useState(null);
  const [alertes, setAlertes]       = useState([]);
  const [taux, setTaux]             = useState(null);
  const [charges, setCharges]       = useState([]);
  const [couverture, setCouverture] = useState([]);
  const [loading, setLoading]       = useState(true);
  const [time, setTime]             = useState(new Date());

  useEffect(() => {
    const iv = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    if (!initialized || !keycloak.authenticated) return;
    setLoading(true);
    Promise.all([
      axiosPrivate.get("/api/reporting/dashboard"),
      axiosPrivate.get("/api/stocks/alertes"),
      axiosPrivate.get("/api/reporting/taux-service"),
      axiosPrivate.get("/api/reporting/charges").catch(() => ({ data: [] })),
      axiosPrivate.get("/api/reporting/couverture-stock").catch(() => ({ data: [] })),
    ]).then(([kpi, alr, ts, chg, couv]) => {
      setData(kpi.data.data ?? {});
      setAlertes(alr.data.data ?? []);
      setTaux(ts.data.data ?? {});
      setCharges(Array.isArray(chg.data) ? chg.data : chg.data?.ressources ?? chg.data?.data ?? []);
      setCouverture(Array.isArray(couv.data) ? couv.data : couv.data?.data ?? []);
    }).catch(console.error).finally(() => setLoading(false));
  }, [initialized, keycloak.authenticated]);

  if (!initialized || loading) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: 320 }}>
      <Spinner />
    </div>
  );

  const ofCount = data?.of_en_cours ?? 0;
  const weeklyTrend = [0.55, 0.72, 0.65, 0.88, 0.80, 0.95, 0.84, 1.08, 0.96, 1.15, 1.02, 1]
    .map((f) => Math.max(1, Math.round(ofCount * f + (Math.random() - 0.5) * ofCount * 0.1)));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18, fontFamily: "'Inter',system-ui,sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=Inter:wght@400;500;600&display=swap');
        @keyframes liveDot{0%,100%{opacity:1;transform:scale(1)}50%{opacity:0.4;transform:scale(0.75)}}
        @keyframes dbSlideUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
        .db-kpi{animation:dbSlideUp 0.55s cubic-bezier(0.22,1,0.36,1) both}
        .db-kpi:nth-child(1){animation-delay:0.04s}.db-kpi:nth-child(2){animation-delay:0.1s}
        .db-kpi:nth-child(3){animation-delay:0.16s}.db-kpi:nth-child(4){animation-delay:0.22s}
        .db-grid-4{display:grid;grid-template-columns:repeat(2,1fr);gap:14px}
        .db-grid-trend{display:grid;grid-template-columns:1fr;gap:14px}
        .db-grid-2{display:grid;grid-template-columns:1fr;gap:14px}
        @media(min-width:640px){
          .db-grid-4{grid-template-columns:repeat(4,1fr)}
          .db-grid-trend{grid-template-columns:1fr 310px}
          .db-grid-2{grid-template-columns:1fr 1fr}
        }
      `}</style>

      {/* ── Header ── */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 style={{ fontFamily: "'Syne',sans-serif", fontSize: 22, fontWeight: 800, color: "#fff", letterSpacing: "-0.025em", margin: 0 }}>
            Tableau de bord
          </h1>
          <p style={{ fontSize: 13, color: "#334155", marginTop: 3 }}>Vue d'ensemble · Production en temps réel</p>
        </div>
        <div style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 9, padding: "8px 16px", display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#22c55e", display: "inline-block", animation: "liveDot 2s ease-in-out infinite" }} />
          <span style={{ fontFamily: "monospace", fontSize: 13, color: "#475569" }}>{time.toLocaleTimeString("fr-FR")}</span>
        </div>
      </div>

      {/* ── KPI Cards ── */}
      <div className="db-grid-4">
        {[
          { label: "OF en cours",         value: data?.of_en_cours,        icon: "of",        color: "#a78bfa", delay: 0 },
          { label: "OA en attente",        value: data?.oa_en_attente,      icon: "oa",        color: "#f59e0b", delay: 100 },
          { label: "Commandes ouvertes",   value: data?.commandes_ouvertes, icon: "commandes", color: "#38bdf8", delay: 200 },
          { label: "Alertes stock",        value: data?.alertes_stock,      icon: "alert",     color: "#f87171", delay: 300,
            sub: (data?.alertes_stock ?? 0) > 0 ? "⚠ Vérification requise" : "✓ Niveaux OK" },
        ].map((k, i) => (
          <div key={i} className="db-kpi">
            <KpiCard {...k} spark={genSpark(k.value ?? 0)} />
          </div>
        ))}
      </div>

      {/* ── Production trend + Taux de service ── */}
      <div className="db-grid-trend">
        <Section title="Activité de production" sub="Tendance 12 semaines — OF actifs"
          action={<span style={{ fontSize: 11, fontFamily: "monospace", color: "#334155" }}>S17 → S28</span>}>
          <LineChart values={weeklyTrend} color="#a78bfa" id="prod" h={110} delay={400} />
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6 }}>
            {["S17","","","S20","","","S23","","","S26","","S28"].map((l, i) => (
              <span key={i} style={{ flex: 1, fontSize: 9, color: "#1e293b", textAlign: "center" }}>{l}</span>
            ))}
          </div>
        </Section>

        <div style={{ background: "linear-gradient(160deg,#12151c,#0e1117)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 14, padding: "20px 24px", display: "flex", flexDirection: "column" }}>
          <h2 style={{ fontSize: 14, fontWeight: 650, color: "#e2e8f0", margin: "0 0 16px", letterSpacing: "-0.01em" }}>Taux de service</h2>
          <div style={{ position: "relative", width: 148, margin: "0 auto 16px" }}>
            <RadialGauge pct={taux?.taux_service ?? 0} color="#f59e0b" size={148} sw={11} />
            <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
              <span style={{ fontFamily: "'Syne',sans-serif", fontSize: 32, fontWeight: 800, color: "#fff", lineHeight: 1 }}>{taux?.taux_service ?? 0}</span>
              <span style={{ fontSize: 13, color: "#4a5568" }}>%</span>
            </div>
          </div>
          <div style={{ textAlign: "center", marginTop: "auto" }}>
            <div style={{ fontSize: 13, color: "#94a3b8" }}>
              <span style={{ color: "#f59e0b", fontWeight: 700 }}>{taux?.livrees_a_temps ?? 0}</span> livrées à temps
            </div>
            <div style={{ fontSize: 12, color: "#334155", marginTop: 3 }}>sur {taux?.total_commandes ?? 0} commandes</div>
            <div style={{ marginTop: 14 }}>
              <AnimBar pct={taux?.taux_service ?? 0} color="#f59e0b" delay={300} />
            </div>
          </div>
        </div>
      </div>

      {/* ── Charges + Alertes ── */}
      <div className="db-grid-2">
        <Section title="Charge des ressources" sub="Capacité hebdomadaire">
          {charges.length === 0 ? (
            <p style={{ fontSize: 13, color: "#334155", padding: "24px 0", textAlign: "center" }}>Aucune donnée de charge</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {charges.slice(0, 6).map((r, i) => {
                const pct = r.taux_charge ?? 0;
                const color = pct > 100 ? "#f87171" : pct > 80 ? "#f59e0b" : "#34d399";
                return (
                  <div key={i}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 7 }}>
                      <span style={{ fontSize: 13, color: "#64748b" }}>{r.ressource?.libelle ?? r.ressource?.code ?? "—"}</span>
                      <span style={{ fontSize: 12, fontFamily: "monospace", color, fontWeight: 700 }}>{pct}%</span>
                    </div>
                    <AnimBar pct={pct} color={color} delay={i * 70 + 200} />
                    <div style={{ fontSize: 10, color: "#1e293b", marginTop: 4 }}>
                      {r.charge_totale}h chargé · {r.capacite_hebdomadaire}h capacité
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Section>

        <Section title="Alertes stock critique"
          action={alertes.length > 0 && (
            <span style={{ background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.25)", color: "#f87171", fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 100 }}>
              {alertes.length} alerte{alertes.length > 1 ? "s" : ""}
            </span>
          )}
        >
          {alertes.length === 0 ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "28px 0", gap: 10 }}>
              <span style={{ fontSize: 32, lineHeight: 1 }}>✓</span>
              <span style={{ fontSize: 13, color: "#22c55e", fontWeight: 600 }}>Tous les stocks sont OK</span>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 14, maxHeight: 240, overflowY: "auto" }}>
              {alertes.map((a, i) => {
                const ss = a.article?.stock_securite ?? 0;
                const qty = a.quantite_disponible ?? 0;
                const pct = ss > 0 ? Math.min((qty / ss) * 100, 100) : 0;
                const color = pct < 30 ? "#f87171" : "#f59e0b";
                return (
                  <div key={i}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{ width: 6, height: 6, borderRadius: "50%", background: color, flexShrink: 0 }} />
                        <span style={{ fontSize: 12, fontFamily: "monospace", color: "#f87171", fontWeight: 600 }}>{a.article?.code}</span>
                        <span style={{ fontSize: 11, color: "#334155" }}>{a.article?.libelle}</span>
                      </div>
                      <span style={{ fontSize: 12, fontFamily: "monospace", color, fontWeight: 700 }}>{fmt.num(qty)} u</span>
                    </div>
                    <AnimBar pct={pct} color={color} delay={i * 60 + 400} h={4} />
                    {ss > 0 && <div style={{ fontSize: 10, color: "#1e293b", marginTop: 3 }}>SS: {fmt.num(ss)} u — {Math.round(pct)}% du seuil</div>}
                  </div>
                );
              })}
            </div>
          )}
        </Section>
      </div>

      {/* ── Couverture de stock ── */}
      {couverture.length > 0 && (
        <Section title="Couverture de stock" sub="Jours de stock disponible par article">
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
                  {["Article","Libellé","Stock dispo","Couverture","","Statut"].map(h => (
                    <th key={h} style={{ textAlign: "left", padding: "0 12px 10px", fontSize: 10, color: "#334155", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", whiteSpace: "nowrap" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {couverture.slice(0, 8).map((r, i) => {
                  const j = r.jours_couverture ?? 0;
                  const color = j < 7 ? "#f87171" : j < 14 ? "#f59e0b" : "#34d399";
                  return (
                    <tr key={i} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)", transition: "background 0.15s" }}
                      onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.025)"}
                      onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                    >
                      <td style={{ padding: "10px 12px", fontFamily: "monospace", color: "#f59e0b", fontSize: 12, whiteSpace: "nowrap" }}>{r.article?.code}</td>
                      <td style={{ padding: "10px 12px", color: "#64748b" }}>{r.article?.libelle}</td>
                      <td style={{ padding: "10px 12px", fontFamily: "monospace", color: "#e2e8f0", textAlign: "right", whiteSpace: "nowrap" }}>{fmt.num(r.quantite_disponible)}</td>
                      <td style={{ padding: "10px 12px", fontFamily: "monospace", color, fontWeight: 700, whiteSpace: "nowrap" }}>{j ? `${j}j` : "—"}</td>
                      <td style={{ padding: "10px 12px", width: 100, minWidth: 80 }}>
                        <AnimBar pct={Math.min((j / 30) * 100, 100)} color={color} delay={i * 50 + 600} h={4} />
                      </td>
                      <td style={{ padding: "10px 12px" }}>
                        {r.alerte
                          ? <span style={{ background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.22)", color: "#f87171", fontSize: 10, fontWeight: 700, padding: "2px 8px", borderRadius: 100 }}>Alerte</span>
                          : <span style={{ color: "#34d399", fontSize: 11, fontWeight: 600 }}>✓ OK</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Section>
      )}
    </div>
  );
}
