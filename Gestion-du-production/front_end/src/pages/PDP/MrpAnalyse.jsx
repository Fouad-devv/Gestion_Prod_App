import { useState } from "react";
import useAxiosPrivate from "../../api/useAxiosPrivate";
import { Card } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";
import { Btn, Select, Input } from "../../components/ui/Form";

// ── Row definitions ──────────────────────────────────────────────────────────
const ROWS = [
  { key: "BB",          label: "Besoin Brut",      color: "text-sky-400",     bg: "bg-sky-400/5",     stickyBg: "rgb(14 30 40)"   },
  { key: "OA",          label: "Réceptions OA",    color: "text-blue-400",    bg: "bg-blue-400/5",    stickyBg: "rgb(14 25 40)",   optional: true },
  { key: "OF",          label: "Réceptions OF",    color: "text-purple-400",  bg: "bg-purple-400/5",  stickyBg: "rgb(22 14 36)",   optional: true },
  { key: "SP",          label: "Stock Projeté",    color: "text-violet-400",  bg: "bg-violet-400/5",  stickyBg: "rgb(20 14 36)"    },
  { key: "OP_fin",      label: "OP Fin de Pér.",   color: "text-emerald-400", bg: "bg-emerald-400/5", stickyBg: "rgb(12 28 22)"    },
  { key: "OP_debut",    label: "OP Début de Pér.", color: "text-amber-400",   bg: "bg-amber-400/5",   stickyBg: "rgb(30 22 10)"    },
];

// ── Helpers ──────────────────────────────────────────────────────────────────
function fmt(v) {
  if (v === 0 || v === null || v === undefined) return <span className="text-zinc-700">—</span>;
  return v.toLocaleString("fr-FR", { maximumFractionDigits: 1 });
}

function TypeBadge({ type }) {
  const map = {
    PF:  "text-amber-400 bg-amber-400/10 border-amber-400/30",
    MP:  "text-sky-400 bg-sky-400/10 border-sky-400/30",
    SP:  "text-purple-400 bg-purple-400/10 border-purple-400/30",
    SA:  "text-emerald-400 bg-emerald-400/10 border-emerald-400/30",
  };
  const cls = map[type] ?? "text-zinc-400 bg-zinc-700/40 border-zinc-600";
  return (
    <span className={`inline-block text-xs font-medium px-1.5 py-0.5 rounded border ${cls}`}>
      {type}
    </span>
  );
}

// ── Article MRP table ────────────────────────────────────────────────────────
function ArticleTable({ article, periods }) {
  const { mrp, parametres, niveau, coefficient, code, libelle, type, unite } = article;
  const indent = niveau * 20;

  // Determine which optional rows have data
  const hasOA = mrp.OA_arrivals?.some(v => v > 0);
  const hasOF = mrp.OF_arrivals?.some(v => v > 0);

  const rowData = {
    BB:       mrp.BB,
    OA:       mrp.OA_arrivals,
    OF:       mrp.OF_arrivals,
    SP:       mrp.SP,
    OP_fin:   mrp.OP_fin,
    OP_debut: mrp.OP_debut,
  };

  const visibleRows = ROWS.filter(r => {
    if (r.key === "OA" && !hasOA) return false;
    if (r.key === "OF" && !hasOF) return false;
    return true;
  });

  return (
    <div className="mb-2 rounded-md border border-zinc-700/50 overflow-hidden" style={{ marginLeft: indent }}>
      {/* Article header — scrolls with table */}
      <div className="flex flex-wrap items-center gap-3 px-3 py-2 bg-zinc-800/60 border-b border-zinc-700/50">
        {niveau > 0 && (
          <span className="text-zinc-600 text-xs font-mono select-none">└─</span>
        )}
        <TypeBadge type={type} />
        <span className="font-mono text-amber-400 text-xs font-semibold">{code}</span>
        <span className="text-zinc-300 text-sm">{libelle}</span>
        {unite && <span className="text-zinc-500 text-xs">({unite})</span>}

        <div className="ml-auto flex flex-wrap items-center gap-3 text-xs">
          {niveau > 0 && (
            <span className="text-zinc-500">
              Coeff: <span className="text-zinc-300 font-mono">{coefficient}</span>
            </span>
          )}
          <span className="text-zinc-500">SS: <span className="text-zinc-300 font-mono">{parametres.SS}</span></span>
          <span className="text-zinc-500">Lot: <span className="text-zinc-300 font-mono">{parametres.L}</span></span>
          <span className="text-zinc-500">Délai: <span className="text-zinc-300 font-mono">{parametres.delai_jours}j</span></span>
          <span className="text-zinc-500">Stock initial: <span className="text-emerald-400 font-mono font-semibold">{mrp.OL}</span></span>
        </div>
      </div>

      {/* MRP table — full horizontal scroll */}
      <div className="overflow-x-auto">
        <table className="text-xs border-collapse" style={{ minWidth: "max-content", width: "100%" }}>
          <thead>
            <tr className="bg-zinc-900/80">
              <th className="sticky left-0 z-20 text-left text-zinc-500 font-semibold uppercase tracking-wider py-2 px-3 whitespace-nowrap w-36 border-b border-r border-zinc-700/50"
                  style={{ backgroundColor: "#111113" }}>
                Indicateur
              </th>
              {periods.map(p => (
                <th key={`${p.semaine}-${p.annee}`} className="text-center text-zinc-500 font-semibold py-2 px-2 whitespace-nowrap w-14 border-b border-zinc-700/50">
                  S{p.semaine}
                  <span className="text-zinc-700">/{String(p.annee).slice(2)}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row) => (
              <tr key={row.key} className={`border-t border-zinc-800/40 ${row.bg}`}>
                <td className={`sticky left-0 z-10 py-1.5 px-3 font-medium whitespace-nowrap border-r border-zinc-800 ${row.color}`}
                    style={{ backgroundColor: row.stickyBg }}>
                  {row.label}
                </td>
                {(rowData[row.key] ?? []).map((v, i) => {
                  const isNeg = row.key === "SP" && v < 0;
                  return (
                    <td
                      key={i}
                      className={`text-center py-1.5 px-3 font-mono tabular-nums ${
                        isNeg ? "text-red-400 font-semibold" : row.color
                      }`}
                    >
                      {fmt(v)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Main component ───────────────────────────────────────────────────────────
export default function MrpAnalyse({ pfArticles = [] }) {
  const axiosPrivate = useAxiosPrivate();

  const currentYear = new Date().getFullYear();
  const [selectedArticle, setSelectedArticle] = useState("");
  const [annee, setAnnee]                     = useState(currentYear);
  const [debutSemaine, setDebutSemaine]        = useState(1);
  const [periodes, setPeriodes]                = useState(12);
  const [result, setResult]                    = useState(null);
  const [loading, setLoading]                  = useState(false);
  const [error, setError]                      = useState(null);

  const calculate = async () => {
    if (!selectedArticle) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await axiosPrivate.get(
        `/api/pdp/mrp/${selectedArticle}?annee=${annee}&debut_semaine=${debutSemaine}&periodes=${periodes}`
      );
      setResult(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* ── Controls ── */}
      <Card className="p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs text-zinc-500 font-medium uppercase tracking-wide mb-1.5">
              Article (PF)
            </label>
            <Select value={selectedArticle} onChange={e => setSelectedArticle(e.target.value)}>
              <option value="">-- Sélectionner un article --</option>
              {pfArticles.map(a => (
                <option key={a._id} value={a._id}>{a.code} — {a.libelle}</option>
              ))}
            </Select>
          </div>

          <div>
            <label className="block text-xs text-zinc-500 font-medium uppercase tracking-wide mb-1.5">
              Année
            </label>
            <Select value={annee} onChange={e => setAnnee(+e.target.value)}>
              {[currentYear - 1, currentYear, currentYear + 1].map(y => (
                <option key={y} value={y}>{y}</option>
              ))}
            </Select>
          </div>

          <div style={{ width: 90 }}>
            <label className="block text-xs text-zinc-500 font-medium uppercase tracking-wide mb-1.5">
              Semaine début
            </label>
            <Input
              type="number"
              value={debutSemaine}
              onChange={e => setDebutSemaine(Math.min(52, Math.max(1, +e.target.value)))}
              min={1}
              max={52}
            />
          </div>

          <div style={{ width: 90 }}>
            <label className="block text-xs text-zinc-500 font-medium uppercase tracking-wide mb-1.5">
              Périodes
            </label>
            <Input
              type="number"
              value={periodes}
              onChange={e => setPeriodes(Math.min(52, Math.max(1, +e.target.value)))}
              min={1}
              max={52}
            />
          </div>

          <Btn onClick={calculate} disabled={!selectedArticle || loading}>
            {loading ? "Calcul…" : "Calculer MRP"}
          </Btn>
        </div>
      </Card>

      {/* ── Result ── */}
      {loading && <Spinner />}

      {error && (
        <Card className="p-4 text-red-400 text-sm border border-red-500/20">
          Erreur : {error}
        </Card>
      )}

      {result && !loading && (
        <div className="space-y-1">
          {/* Legend */}
          <div className="flex flex-wrap gap-3 text-xs mb-3">
            {ROWS.map(r => (
              <span key={r.key} className={`flex items-center gap-1 ${r.color}`}>
                <span className="w-2 h-2 rounded-sm inline-block" style={{ background: "currentColor", opacity: 0.6 }} />
                {r.label}
              </span>
            ))}
            <span className="flex items-center gap-1 text-zinc-500 ml-2">
              OL = stock initial disponible au début de la planification
            </span>
          </div>

          {/* One table per article in BOM */}
          {result.articles.map((art, i) => (
            <ArticleTable
              key={art._id ? `${art._id}-${i}` : i}
              article={art}
              periods={result.periods}
            />
          ))}

          <p className="text-xs text-zinc-600 mt-2">
            SS = stock de sécurité · Lot = lot minimum · Délai = délai appro en jours · OL = stock disponible initial
          </p>
        </div>
      )}

      {!result && !loading && !error && (
        <Card className="p-10 text-center text-zinc-600">
          Sélectionnez un article PF et cliquez sur «&nbsp;Calculer MRP&nbsp;» pour afficher l'analyse.
        </Card>
      )}
    </div>
  );
}
