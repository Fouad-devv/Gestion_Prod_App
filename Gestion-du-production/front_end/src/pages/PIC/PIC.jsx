import { useEffect, useState } from "react";
import useAxiosPrivate from "../../api/useAxiosPrivate";
import { PageHeader, Modal } from "../../components/ui/Layout";
import { Card } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";
import { Badge } from "../../components/ui/Badge";
import { Btn, Select } from "../../components/ui/Form";
import { useKeycloak } from "@react-keycloak/web";

const MONTHS = ["Jan", "Fév", "Mar", "Avr", "Mai", "Jun", "Jul", "Aoû", "Sep", "Oct", "Nov", "Déc"];

const ROWS = [
  { key: "prevision_ventes",     label: "Prévi. ventes",    color: "text-sky-400",     editable: true },
  { key: "prevision_production", label: "Prévi. prod.",     color: "text-amber-400",   editable: true },
  { key: "stock_cible",          label: "Stock cible",      color: "text-violet-400",  editable: true },
  { key: "realise_ventes",       label: "Réalisé ventes",   color: "text-emerald-400", editable: true },
  { key: "realise_production",   label: "Réalisé prod.",    color: "text-teal-400",    editable: true },
];

export default function PIC() {
  const axiosPrivate = useAxiosPrivate();
  const { keycloak, initialized } = useKeycloak();

  const [annee, setAnnee] = useState(new Date().getFullYear());
  const [data, setData] = useState([]);
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createModal, setCreateModal] = useState(false);
  const [newArticle, setNewArticle] = useState("");

  // Inline edit state: { picId, mois (1-12), key, value }
  const [editCell, setEditCell] = useState(null);

  const fetchPIC = async (year) => {
    setLoading(true);
    try {
      const res = await axiosPrivate.get(`/api/pic?annee=${year}`);
      setData(Array.isArray(res.data) ? res.data : res.data.data ?? []);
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
    fetchPIC(annee);
  }, [annee, initialized, keycloak.authenticated]);

  const createPIC = async () => {
    if (!newArticle) return alert("Sélectionnez un article.");
    // Check if already exists
    if (data.some(d => (d.article?._id ?? d.article) === newArticle)) {
      return alert("Un PIC existe déjà pour cet article et cette année.");
    }
    try {
      const periodes = Array.from({ length: 12 }, (_, i) => ({
        annee,
        mois: i + 1,
        prevision_ventes: 0,
        prevision_production: 0,
        stock_cible: 0,
        realise_ventes: 0,
        realise_production: 0,
      }));
      await axiosPrivate.post("/api/pic", { article: newArticle, annee, periodes });
      setCreateModal(false);
      setNewArticle("");
      fetchPIC(annee);
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  const saveCell = async (picId, mois, key, value) => {
    try {
      await axiosPrivate.put(`/api/pic/${picId}/periode`, {
        mois,
        [key]: Number(value),
      });
      // Optimistic local update
      setData(prev => prev.map(pic => {
        if (pic._id !== picId) return pic;
        return {
          ...pic,
          periodes: pic.periodes.map(p =>
            p.mois === mois ? { ...p, [key]: Number(value) } : p
          ),
        };
      }));
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    } finally {
      setEditCell(null);
    }
  };

  const valider = async (picId) => {
    try {
      await axiosPrivate.patch(`/api/pic/${picId}/valider`);
      fetchPIC(annee);
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  const CellInput = ({ picId, mois, rowKey, value }) => {
    const [val, setVal] = useState(value ?? 0);
    return (
      <input
        autoFocus
        type="number"
        className="w-16 bg-zinc-700 border border-amber-500 text-zinc-100 rounded px-1 py-0.5 text-xs text-center focus:outline-none"
        value={val}
        onChange={e => setVal(e.target.value)}
        onBlur={() => saveCell(picId, mois, rowKey, val)}
        onKeyDown={e => {
          if (e.key === "Enter") saveCell(picId, mois, rowKey, val);
          if (e.key === "Escape") setEditCell(null);
        }}
      />
    );
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Plan Industriel et Commercial (PIC)"
        subtitle="Prévisions mensuelles de ventes et production — cliquer une cellule pour éditer"
        action={
          <div className="flex gap-2">
            <Select value={annee} onChange={e => setAnnee(+e.target.value)}>
              {[2024, 2025, 2026, 2027].map(y => <option key={y} value={y}>{y}</option>)}
            </Select>
            <Btn onClick={() => setCreateModal(true)}>+ Nouveau PIC</Btn>
          </div>
        }
      />

      {loading ? <Spinner /> : (
        <>
          {(data || []).length === 0 && (
            <Card className="p-10 text-center text-zinc-600">
              Aucun PIC pour {annee} —{" "}
              <button className="text-amber-400 hover:underline" onClick={() => setCreateModal(true)}>Créer un PIC</button>
            </Card>
          )}

          {(data || []).map(pic => (
            <Card key={pic._id} className="p-5">
              <div className="flex items-center gap-3 mb-4">
                <span className="font-mono text-amber-400 text-sm">{pic.article?.code}</span>
                <span className="text-zinc-300 text-sm">{pic.article?.libelle}</span>
                {pic.valide && <Badge label="validé" />}
                <div className="ml-auto flex gap-2">
                  {!pic.valide && (
                    <Btn variant="success" size="xs" onClick={() => valider(pic._id)}>Valider PIC</Btn>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr>
                      <td className="text-zinc-500 pr-4 pb-2 font-medium min-w-[130px]">Indicateur</td>
                      {MONTHS.map(m => (
                        <td key={m} className="text-zinc-500 text-center pb-2 min-w-[62px] font-medium">{m}</td>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {ROWS.map(row => (
                      <tr key={row.key} className="border-t border-zinc-800/50">
                        <td className={`py-2 pr-4 font-medium ${row.color} whitespace-nowrap`}>{row.label}</td>
                        {MONTHS.map((_, idx) => {
                          const mois = idx + 1;
                          const p = pic.periodes?.find(p => p.mois === mois);
                          const val = p?.[row.key] ?? 0;
                          const isEditing = editCell?.picId === pic._id && editCell?.mois === mois && editCell?.key === row.key;

                          return (
                            <td key={idx} className="text-center py-1.5">
                              {isEditing && row.editable && !pic.valide ? (
                                <CellInput picId={pic._id} mois={mois} rowKey={row.key} value={val} />
                              ) : (
                                <span
                                  className={`text-zinc-300 ${row.editable && !pic.valide ? "cursor-pointer hover:text-amber-400 hover:underline" : ""}`}
                                  onClick={() => {
                                    if (row.editable && !pic.valide) {
                                      setEditCell({ picId: pic._id, mois, key: row.key });
                                    }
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
                  </tbody>
                </table>
              </div>
              {!pic.valide && (
                <p className="text-xs text-zinc-600 mt-2">Cliquez sur une valeur pour la modifier. Appuyez sur Entrée ou cliquez ailleurs pour sauvegarder.</p>
              )}
            </Card>
          ))}
        </>
      )}

      {/* ── Create Modal */}
      <Modal open={createModal} title={`Nouveau PIC — ${annee}`} onClose={() => setCreateModal(false)}>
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
          <p className="text-xs text-zinc-500">Un PIC sera créé avec 12 mois à zéro. Vous pourrez ensuite éditer chaque cellule.</p>
        </div>
        <div className="flex gap-2 mt-4">
          <Btn onClick={createPIC}>Créer PIC</Btn>
          <Btn variant="secondary" onClick={() => setCreateModal(false)}>Annuler</Btn>
        </div>
      </Modal>
    </div>
  );
}
