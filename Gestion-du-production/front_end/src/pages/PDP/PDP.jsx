import { useEffect, useState } from "react";
import useAxiosPrivate from "../../api/useAxiosPrivate";
import { PageHeader, Modal } from "../../components/ui/Layout";
import { Card } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";
import { Badge } from "../../components/ui/Badge";
import { Btn, Select } from "../../components/ui/Form";
import { useKeycloak } from "@react-keycloak/web";
import MrpAnalyse from "./MrpAnalyse";

const EDITABLE_ROWS = [
  { key: "besoin_brut",       label: "Besoin brut",      color: "text-sky-400",    editable: true },
  { key: "stock_disponible",  label: "Stock dispo",      color: "text-zinc-300",   editable: false },
  { key: "besoin_net",        label: "Besoin net",       color: "text-amber-400",  editable: false },
  { key: "quantite_planifiee",label: "Qté planifiée",    color: "text-emerald-400",editable: true },
  { key: "stock_projete",     label: "Stock projeté",    color: "text-violet-400", editable: false },
];

export default function PDP() {
  const axiosPrivate = useAxiosPrivate();
  const { keycloak, initialized } = useKeycloak();

  const [tab, setTab] = useState("pdp"); // "pdp" | "mrp"
  const [annee, setAnnee] = useState(new Date().getFullYear());
  const [data, setData] = useState([]);
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createModal, setCreateModal] = useState(false);
  const [newArticle, setNewArticle] = useState("");

  // Inline edit: { pdpId, semaine, annee, key, value }
  const [editCell, setEditCell] = useState(null);

  const fetchPDP = async (year) => {
    setLoading(true);
    try {
      const res = await axiosPrivate.get(`/api/pdp?annee=${year}`);
      const pdps = Array.isArray(res.data) ? res.data : res.data.data ?? [];

      // Auto-fill missing weeks for any PDP that has < 52 weeks
      const incomplete = pdps.filter(p => p.semaines?.length < 52);
      if (incomplete.length > 0) {
        await Promise.all(incomplete.map(p =>
          axiosPrivate.patch(`/api/pdp/${p._id}/fill-weeks`).catch(() => {})
        ));
        // Re-fetch after filling
        const res2 = await axiosPrivate.get(`/api/pdp?annee=${year}`);
        setData(Array.isArray(res2.data) ? res2.data : res2.data.data ?? []);
      } else {
        setData(pdps);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchArticles = async () => {
    try {
      const res = await axiosPrivate.get("/api/articles?type=PF&actif=true");
      setArticles(Array.isArray(res.data) ? res.data : res.data.data ?? []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (!initialized || !keycloak.authenticated) return;
    fetchArticles();
  }, [initialized, keycloak.authenticated]);

  useEffect(() => {
    if (!initialized || !keycloak.authenticated) return;
    fetchPDP(annee);
  }, [annee, initialized, keycloak.authenticated]);

  const createPDP = async () => {
    if (!newArticle) return alert("Sélectionnez un article.");
    if (data.some(d => (d.article?._id ?? d.article) === newArticle)) {
      return alert("Un PDP existe déjà pour cet article et cette année.");
    }
    try {
      // Generate 12 weeks starting from week 1 of the year
      const semaines = Array.from({ length: 52 }, (_, i) => ({
        semaine: i + 1,
        annee,
        besoin_brut: 0,
        stock_disponible: 0,
        besoin_net: 0,
        quantite_planifiee: 0,
        stock_projete: 0,
        ferme: false,
      }));
      await axiosPrivate.post("/api/pdp", { article: newArticle, annee, semaines });
      setCreateModal(false);
      setNewArticle("");
      fetchPDP(annee);
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  const saveCell = async (pdpId, semaine, sAnnee, key, value) => {
    try {
      await axiosPrivate.put(`/api/pdp/${pdpId}/semaine`, {
        semaine,
        annee: sAnnee,
        champ: key,
        valeur: Number(value),
      });
      setData(prev => prev.map(pdp => {
        if (pdp._id !== pdpId) return pdp;
        return {
          ...pdp,
          semaines: pdp.semaines.map(s =>
            s.semaine === semaine && s.annee === sAnnee ? { ...s, [key]: Number(value) } : s
          ),
        };
      }));
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    } finally {
      setEditCell(null);
    }
  };

  const toggleFreeze = async (pdpId, semaine, sAnnee, currentFerme) => {
    try {
      await axiosPrivate.patch(`/api/pdp/${pdpId}/fermer-semaine`, {
        semaine,
        annee: sAnnee,
        ferme: !currentFerme,
      });
      setData(prev => prev.map(pdp => {
        if (pdp._id !== pdpId) return pdp;
        return {
          ...pdp,
          semaines: pdp.semaines.map(s =>
            s.semaine === semaine && s.annee === sAnnee ? { ...s, ferme: !currentFerme } : s
          ),
        };
      }));
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  const CellInput = ({ pdpId, semaine, sAnnee, rowKey, value }) => {
    const [val, setVal] = useState(value ?? 0);
    return (
      <input
        autoFocus
        type="number"
        className="w-16 bg-zinc-700 border border-amber-500 text-zinc-100 rounded px-1 py-0.5 text-xs text-center focus:outline-none"
        value={val}
        onChange={e => setVal(e.target.value)}
        onBlur={() => saveCell(pdpId, semaine, sAnnee, rowKey, val)}
        onKeyDown={e => {
          if (e.key === "Enter") saveCell(pdpId, semaine, sAnnee, rowKey, val);
          if (e.key === "Escape") setEditCell(null);
        }}
      />
    );
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Plan Directeur de Production (PDP)"
        subtitle="Planification hebdomadaire et analyse MRP/CBN"
        action={
          tab === "pdp" ? (
            <div className="flex gap-2">
              <Select value={annee} onChange={e => setAnnee(+e.target.value)}>
                {[2024, 2025, 2026, 2027].map(y => <option key={y} value={y}>{y}</option>)}
              </Select>
              <Btn onClick={() => setCreateModal(true)}>+ Nouveau PDP</Btn>
            </div>
          ) : null
        }
      />

      {/* ── Tab toggle ── */}
      <div className="flex gap-1 border-b border-zinc-800 pb-0">
        {[
          { id: "pdp", label: "Vue Hebdomadaire" },
          { id: "mrp", label: "Analyse MRP / CBN" },
        ].map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 text-sm font-medium rounded-t transition-colors ${
              tab === t.id
                ? "bg-zinc-800 text-amber-400 border border-zinc-700 border-b-zinc-800 -mb-px"
                : "text-zinc-500 hover:text-zinc-300"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ── MRP Tab ── */}
      {tab === "mrp" && <MrpAnalyse pfArticles={articles} />}

      {/* ── PDP Tab ── */}
      {tab === "pdp" && loading && <Spinner />}
      {tab === "pdp" && !loading && (
        <>
          {data.length === 0 && (
            <Card className="p-10 text-center text-zinc-600">
              Aucun PDP pour {annee} —{" "}
              <button className="text-amber-400 hover:underline" onClick={() => setCreateModal(true)}>Créer un PDP</button>
            </Card>
          )}

          {data.map(pdp => {
            const semaines = [...(pdp.semaines ?? [])].sort((a, b) =>
              a.annee !== b.annee ? a.annee - b.annee : a.semaine - b.semaine
            );
            return (
              <Card key={pdp._id} className="p-5">
                <div className="flex items-center gap-3 mb-4">
                  <span className="font-mono text-amber-400 text-sm">{pdp.article?.code}</span>
                  <span className="text-zinc-300 text-sm">{pdp.article?.libelle}</span>
                  {pdp.valide && <Badge label="validé" />}
                  <span className="text-zinc-500 text-xs ml-auto">
                    {semaines.length} semaines
                    {semaines.filter(s => s.besoin_brut > 0).length > 0 &&
                      <span className="ml-1 text-amber-500">({semaines.filter(s => s.besoin_brut > 0).length} avec besoin)</span>
                    }
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="text-xs w-full">
                    <thead>
                      <tr>
                        <th className="text-zinc-500 text-left pb-2 pr-4 font-medium min-w-[130px] whitespace-nowrap">Indicateur</th>
                        {semaines.map(s => (
                          <th key={`${s.semaine}-${s.annee}`} className={`text-center pb-2 pr-2 min-w-[70px] font-medium whitespace-nowrap ${s.ferme ? "text-amber-500" : "text-zinc-500"}`}>
                            S{s.semaine}/{String(s.annee).slice(2)}
                            {s.ferme && <span className="ml-1 text-amber-500">🔒</span>}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {EDITABLE_ROWS.map(row => (
                        <tr key={row.key} className="border-t border-zinc-800/50">
                          <td className={`py-2 pr-4 font-medium whitespace-nowrap ${row.color}`}>
                            {row.label}
                            {row.editable && <span className="ml-1 text-zinc-600 text-xs">✎</span>}
                          </td>
                          {semaines.map(s => {
                            const val = s[row.key] ?? 0;
                            const isEditing =
                              editCell?.pdpId === pdp._id &&
                              editCell?.semaine === s.semaine &&
                              editCell?.sAnnee === s.annee &&
                              editCell?.key === row.key;
                            const canEdit = row.editable && !s.ferme;

                            return (
                              <td key={`${s.semaine}-${row.key}`} className={`text-center py-1.5 pr-2 ${s.ferme ? "bg-amber-500/5" : ""}`}>
                                {isEditing ? (
                                  <CellInput
                                    pdpId={pdp._id}
                                    semaine={s.semaine}
                                    sAnnee={s.annee}
                                    rowKey={row.key}
                                    value={val}
                                  />
                                ) : (
                                  <span
                                    className={`${row.color} ${canEdit ? "cursor-pointer hover:underline hover:opacity-80" : "opacity-70"}`}
                                    onClick={() => {
                                      if (canEdit) setEditCell({ pdpId: pdp._id, semaine: s.semaine, sAnnee: s.annee, key: row.key });
                                    }}
                                  >
                                    {val.toLocaleString()}
                                  </span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}

                      {/* Freeze row */}
                      <tr className="border-t border-zinc-800/50">
                        <td className="py-2 pr-4 font-medium text-zinc-500 whitespace-nowrap">Figé (CBN)</td>
                        {semaines.map(s => (
                          <td key={`${s.semaine}-ferme`} className={`text-center py-1.5 pr-2 ${s.ferme ? "bg-amber-500/5" : ""}`}>
                            <button
                              title={s.ferme ? "Dégeler cette semaine" : "Figer cette semaine (pas de modification CBN)"}
                              onClick={() => toggleFreeze(pdp._id, s.semaine, s.annee, s.ferme)}
                              className={`text-xs px-1.5 py-0.5 rounded transition-colors ${s.ferme ? "bg-amber-500/20 text-amber-400 border border-amber-500/40" : "text-zinc-600 hover:text-zinc-400 border border-zinc-700 hover:border-zinc-500"}`}
                            >
                              {s.ferme ? "🔒" : "—"}
                            </button>
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>
                <p className="text-xs text-zinc-600 mt-2">
                  ✎ = éditable | 🔒 = semaine figée (protégée du recalcul CBN) | Cliquer une cellule pour modifier
                </p>
              </Card>
            );
          })}
        </>
      )}

      {/* ── Create Modal */}
      <Modal open={createModal} title={`Nouveau PDP — ${annee}`} onClose={() => setCreateModal(false)}>
        <div className="space-y-3">
          <Select
            label="Article (Produit Fini) *"
            value={newArticle}
            onChange={e => setNewArticle(e.target.value)}
          >
            <option value="">-- Sélectionner un article PF --</option>
            {articles
              .filter(a => !data.some(d => (d.article?._id ?? d.article) === a._id))
              .map(a => (
                <option key={a._id} value={a._id}>{a.code} — {a.libelle}</option>
              ))}
          </Select>
          <p className="text-xs text-zinc-500">Un PDP sera créé avec 12 semaines à zéro. Vous pourrez ensuite éditer les cellules et déclencher le CBN.</p>
        </div>
        <div className="flex gap-2 mt-4">
          <Btn onClick={createPDP}>Créer PDP</Btn>
          <Btn variant="secondary" onClick={() => setCreateModal(false)}>Annuler</Btn>
        </div>
      </Modal>
    </div>
  );
}
