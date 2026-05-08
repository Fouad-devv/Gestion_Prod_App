import { useEffect, useState } from "react";
import { useKeycloak } from "@react-keycloak/web";
import useAxiosPrivate from "../../api/useAxiosPrivate";
import { fmt } from "../../components/ui/Fmt";
import { PageHeader } from "../../components/ui/Layout";
import { Card } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";

/* ── Animated bar ─────────────────────────────────── */
function AnimBar({ pct, color, delay = 0, h = 6 }) {
  const [w, setW] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setW(Math.min(pct ?? 0, 100)), delay + 60);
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

/* ── Radial gauge ─────────────────────────────────── */
function RadialGauge({ pct = 0, color, size = 76, sw = 7 }) {
  const [p, setP] = useState(0);
  useEffect(() => {
    const tid = setTimeout(() => {
      let s = null;
      const run = (ts) => {
        if (!s) s = ts;
        const t = Math.min((ts - s) / 1200, 1);
        setP((1 - Math.pow(1 - t, 3)) * (pct ?? 0));
        if (t < 1) requestAnimationFrame(run);
      };
      requestAnimationFrame(run);
    }, 300);
    return () => clearTimeout(tid);
  }, [pct]);
  const r = (size - sw * 2) / 2;
  const circ = 2 * Math.PI * r;
  const arc = circ * 0.75;
  const cx = size / 2;
  return (
    <svg width={size} height={size} style={{ transform: "rotate(135deg)", flexShrink: 0 }}>
      <circle cx={cx} cy={cx} r={r} fill="none" stroke="rgba(255,255,255,0.07)"
        strokeWidth={sw} strokeDasharray={`${arc} ${circ}`} strokeLinecap="round" />
      <circle cx={cx} cy={cx} r={r} fill="none" stroke={color}
        strokeWidth={sw} strokeDasharray={`${(p / 100) * arc} ${circ}`}
        strokeLinecap="round" style={{ filter: `drop-shadow(0 0 4px ${color}88)` }} />
    </svg>
  );
}

/* ── Section card ─────────────────────────────────── */
function Section({ title, sub, children, badge }) {
  return (
    <div style={{ background: "linear-gradient(160deg,#12151c,#0e1117)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 14, overflow: "hidden" }}>
      <div style={{ padding: "16px 22px", borderBottom: "1px solid rgba(255,255,255,0.06)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <h2 style={{ fontSize: 14, fontWeight: 650, color: "#e2e8f0", margin: 0, letterSpacing: "-0.01em" }}>{title}</h2>
          {sub && <p style={{ fontSize: 11, color: "#334155", marginTop: 2 }}>{sub}</p>}
        </div>
        {badge}
      </div>
      <div style={{ padding: "20px 22px" }}>{children}</div>
    </div>
  );
}

export default function Reporting() {
  const axiosPrivate = useAxiosPrivate();
  const { keycloak, initialized } = useKeycloak();

  const [charges, setCharges]       = useState([]);
  const [couverture, setCouverture] = useState([]);
  const [encours, setEncours]       = useState([]);
  const [loading, setLoading]       = useState(true);

  useEffect(() => {
    if (!initialized || !keycloak.authenticated) return;
    setLoading(true);
    let ok = true;
    Promise.all([
      axiosPrivate.get("/api/reporting/charges"),
      axiosPrivate.get("/api/reporting/couverture-stock"),
      axiosPrivate.get("/api/reporting/encours-of"),
    ]).then(([chg, couv, enc]) => {
      if (!ok) return;
      setCharges(Array.isArray(chg.data) ? chg.data : chg.data?.ressources ?? chg.data?.data ?? []);
      setCouverture(Array.isArray(couv.data) ? couv.data : couv.data?.data ?? []);
      setEncours(Array.isArray(enc.data) ? enc.data : enc.data?.data ?? []);
    }).catch(console.error)
      .finally(() => ok && setLoading(false));
    return () => { ok = false; };
  }, [initialized, keycloak.authenticated]);

  if (!initialized || loading) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: 280 }}>
      <Spinner />
    </div>
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18, fontFamily: "'Inter',system-ui,sans-serif" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=Inter:wght@400;500;600&display=swap');`}</style>

      <PageHeader title="Reporting & Analyse" subtitle="Indicateurs de performance industrielle" />

      {/* ── Charges ressources ── */}
      <Section title="Charges ressources vs capacité" sub="Taux d'utilisation hebdomadaire par ressource"
        badge={
          charges.some(r => (r.taux_charge ?? 0) > 100) && (
            <span style={{ background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.25)", color: "#f87171", fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 100 }}>
              Surcharge détectée
            </span>
          )
        }
      >
        {charges.length === 0 ? (
          <p style={{ fontSize: 13, color: "#334155", textAlign: "center", padding: "20px 0" }}>Aucune donnée de charge</p>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(280px,1fr))", gap: 20 }}>
            {charges.map((r, i) => {
              const pct = r.taux_charge ?? 0;
              const color = pct > 100 ? "#f87171" : pct > 80 ? "#f59e0b" : "#34d399";
              return (
                <div key={i} style={{
                  background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)",
                  borderRadius: 12, padding: "16px 18px",
                  transition: "border-color 0.2s",
                  borderTop: `2px solid ${color}`,
                }}
                  onMouseEnter={e => e.currentTarget.style.borderColor = color + "55"}
                  onMouseLeave={e => e.currentTarget.style.borderTopColor = color}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
                    <div style={{ position: "relative", flexShrink: 0 }}>
                      <RadialGauge pct={Math.min(pct, 100)} color={color} size={68} sw={6} />
                      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", transform: "rotate(0deg)" }}>
                        <span style={{ fontFamily: "'Syne',sans-serif", fontSize: 12, fontWeight: 800, color, lineHeight: 1 }}>{pct}%</span>
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 600, color: "#e2e8f0", marginBottom: 3 }}>{r.ressource?.libelle ?? r.ressource?.code}</div>
                      <div style={{ fontSize: 11, color: "#334155" }}>{r.charge_totale}h / {r.capacite_hebdomadaire}h capacité</div>
                    </div>
                  </div>
                  <AnimBar pct={pct} color={color} delay={i * 60 + 200} h={5} />
                  {pct > 100 && (
                    <div style={{ fontSize: 11, color: "#f87171", marginTop: 6, display: "flex", alignItems: "center", gap: 4 }}>
                      ⚠ Surcharge de {pct - 100}%
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Section>

      {/* ── Couverture de stock ── */}
      <Section title="Couverture de stock" sub="Jours de consommation couverts par le stock actuel">
        {couverture.length === 0 ? (
          <p style={{ fontSize: 13, color: "#334155", textAlign: "center", padding: "20px 0" }}>Aucune donnée</p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
                  {["Article", "Libellé", "Stock dispo", "Couverture", "Tendance", "Statut"].map(h => (
                    <th key={h} style={{ textAlign: "left", padding: "0 14px 10px", fontSize: 10, color: "#334155", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", whiteSpace: "nowrap" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {couverture.map((r, i) => {
                  const j = r.jours_couverture ?? 0;
                  const color = j < 7 ? "#f87171" : j < 14 ? "#f59e0b" : "#34d399";
                  return (
                    <tr key={i} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)", transition: "background 0.15s" }}
                      onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.025)"}
                      onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                    >
                      <td style={{ padding: "11px 14px", fontFamily: "monospace", color: "#f59e0b", fontSize: 12, whiteSpace: "nowrap" }}>{r.article?.code}</td>
                      <td style={{ padding: "11px 14px", color: "#64748b" }}>{r.article?.libelle}</td>
                      <td style={{ padding: "11px 14px", fontFamily: "monospace", color: "#e2e8f0", textAlign: "right", whiteSpace: "nowrap" }}>{fmt.num(r.quantite_disponible)}</td>
                      <td style={{ padding: "11px 14px", fontFamily: "monospace", color, fontWeight: 700, whiteSpace: "nowrap" }}>{j ? `${j}j` : "—"}</td>
                      <td style={{ padding: "11px 14px", minWidth: 120 }}>
                        <AnimBar pct={Math.min((j / 30) * 100, 100)} color={color} delay={i * 40 + 300} h={4} />
                      </td>
                      <td style={{ padding: "11px 14px" }}>
                        {r.alerte
                          ? <span style={{ background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.22)", color: "#f87171", fontSize: 10, fontWeight: 700, padding: "2px 9px", borderRadius: 100 }}>⚠ Alerte</span>
                          : <span style={{ color: "#34d399", fontSize: 11, fontWeight: 600 }}>✓ OK</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      {/* ── Encours de fabrication ── */}
      <Section title="En-cours de fabrication" sub="OF en cours par ressource">
        {encours.length === 0 ? (
          <p style={{ fontSize: 13, color: "#334155", textAlign: "center", padding: "20px 0" }}>Aucun en-cours</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {encours.map((r, i) => (
              <div key={i} style={{
                background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.055)",
                borderRadius: 11, padding: "14px 18px",
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                  <span style={{ fontFamily: "monospace", fontSize: 12, color: "#f59e0b", fontWeight: 600 }}>{r.ressource?.code}</span>
                  <span style={{ fontSize: 13, color: "#94a3b8", flex: 1 }}>{r.ressource?.libelle}</span>
                  <span style={{ fontSize: 11, color: "#334155", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)", padding: "3px 10px", borderRadius: 100 }}>
                    {r.charge_totale}h en charge
                  </span>
                  <div style={{ width: 80 }}>
                    <AnimBar pct={Math.min((r.charge_totale / 40) * 100, 100)} color="#a78bfa" delay={i * 80 + 200} h={4} />
                  </div>
                </div>
                {r.ofs?.length > 0 && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 6, paddingLeft: 12, borderLeft: "2px solid rgba(255,255,255,0.06)" }}>
                    {r.ofs.slice(0, 4).map((of_, j) => (
                      <div key={j} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 12 }}>
                        <span style={{ width: 5, height: 5, borderRadius: "50%", background: "#a78bfa", flexShrink: 0 }} />
                        <span style={{ fontFamily: "monospace", color: "#64748b" }}>{of_.numero}</span>
                        <span style={{ color: "#475569", flex: 1, fontSize: 11 }}>{of_.operation}</span>
                        <span style={{ fontFamily: "monospace", color: "#334155", fontSize: 11 }}>{of_.temps_prevu}h</span>
                      </div>
                    ))}
                    {r.ofs.length > 4 && (
                      <span style={{ fontSize: 11, color: "#334155", paddingLeft: 15 }}>+{r.ofs.length - 4} autres opérations</span>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Section>
    </div>
  );
}
