import { useEffect, useState } from "react";
import useAxiosPrivate from "../../api/useAxiosPrivate";
import { PageHeader, Modal } from "../../components/ui/Layout";
import { Card } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";
import { Table } from "../../components/ui/Table";
import { Badge } from "../../components/ui/Badge";
import { Btn, Input, Select } from "../../components/ui/Form";
import { useKeycloak } from "@react-keycloak/web";

const EMPTY_OP = { ordre: 10, libelle: "", ressource: "", temps_preparation: 0, temps_unitaire: 0, temps_attente: 0 };

export default function Gammes() {
  const axiosPrivate = useAxiosPrivate();
  const { keycloak, initialized } = useKeycloak();

  const [data, setData] = useState([]);
  const [articles, setArticles] = useState([]);
  const [ressources, setRessources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editTarget, setEditTarget] = useState(null);

  // Form state
  const [formArticle, setFormArticle] = useState("");
  const [formOps, setFormOps] = useState([{ ...EMPTY_OP }]);
  const [formActif, setFormActif] = useState(true);

  const fetch = async () => {
    setLoading(true);
    try {
      const res = await axiosPrivate.get("/api/gammes");
      setData(Array.isArray(res.data) ? res.data : res.data.data ?? []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchArticles = async () => {
    try {
      const res = await axiosPrivate.get("/api/articles");
      setArticles(Array.isArray(res.data) ? res.data : res.data.data ?? []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchRessources = async () => {
    try {
      const res = await axiosPrivate.get("/api/ressources");
      setRessources(Array.isArray(res.data) ? res.data : res.data.data ?? []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (!initialized || !keycloak.authenticated) return;
    fetch();
    fetchArticles();
    fetchRessources();
  }, [initialized, keycloak.authenticated]);

  const openCreate = () => {
    setEditTarget(null);
    setFormArticle("");
    setFormOps([{ ...EMPTY_OP }]);
    setFormActif(true);
    setModal(true);
  };

  const openEdit = (g) => {
    setEditTarget(g);
    setFormArticle(g.article?._id ?? g.article);
    setFormOps(g.operations.map(op => ({
      ordre: op.ordre,
      libelle: op.libelle,
      ressource: op.ressource?._id ?? op.ressource ?? "",
      temps_preparation: op.temps_preparation ?? 0,
      temps_unitaire: op.temps_unitaire ?? 0,
      temps_attente: op.temps_attente ?? 0,
    })));
    setFormActif(g.actif);
    setModal(true);
  };

  const addOp = () => {
    const lastOrdre = formOps.length > 0 ? formOps[formOps.length - 1].ordre : 0;
    setFormOps([...formOps, { ...EMPTY_OP, ordre: lastOrdre + 10 }]);
  };

  const removeOp = (i) => setFormOps(formOps.filter((_, idx) => idx !== i));

  const updateOp = (i, field, val) => {
    const updated = [...formOps];
    updated[i] = { ...updated[i], [field]: val };
    setFormOps(updated);
  };

  const totalTime = (ops) =>
    ops.reduce((s, op) => s + (Number(op.temps_preparation) || 0) + (Number(op.temps_unitaire) || 0) + (Number(op.temps_attente) || 0), 0);

  const submit = async () => {
    if (!formArticle) return alert("Sélectionnez l'article.");
    if (formOps.some(op => !op.libelle || !op.ressource)) {
      return alert("Chaque opération doit avoir un libellé et une ressource.");
    }
    const body = {
      article: formArticle,
      operations: formOps.map(op => ({
        ordre: Number(op.ordre),
        libelle: op.libelle,
        ressource: op.ressource,
        temps_preparation: Number(op.temps_preparation),
        temps_unitaire: Number(op.temps_unitaire),
        temps_attente: Number(op.temps_attente),
      })),
      actif: formActif,
    };
    try {
      if (editTarget) {
        await axiosPrivate.put(`/api/gammes/${editTarget._id}`, body);
      } else {
        await axiosPrivate.post("/api/gammes", body);
      }
      setModal(false);
      fetch();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  const remove = async (id) => {
    if (!confirm("Supprimer cette gamme ?")) return;
    try {
      await axiosPrivate.delete(`/api/gammes/${id}`);
      fetch();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  // Articles usable as parent (PF or SF that can be manufactured)
  const gammeArticles = articles.filter(a => a.type === "PF" || a.type === "SF");
  const alreadyHasGamme = new Set(data.map(g => g.article?._id ?? g.article));

  return (
    <div className="space-y-4">
      <PageHeader
        title="Gammes de Fabrication"
        subtitle="Séquences d'opérations et temps par article"
        action={<Btn onClick={openCreate}>+ Nouvelle gamme</Btn>}
      />

      <Card>
        {loading ? (
          <Spinner />
        ) : (
          <Table
            columns={[
              {
                key: "article",
                label: "Article",
                render: r => (
                  <div>
                    <span className="font-mono text-amber-400 text-xs">{r.article?.code}</span>
                    <div className="text-sm">{r.article?.libelle}</div>
                  </div>
                ),
              },
              {
                key: "nb_ops",
                label: "Opérations",
                render: r => <span className="font-mono text-xs bg-zinc-800 px-2 py-0.5 rounded">{r.operations?.length ?? 0}</span>,
              },
              {
                key: "temps_total",
                label: "Temps total (h)",
                render: r => <span className="font-mono text-amber-400">{totalTime(r.operations ?? []).toFixed(2)}h</span>,
              },
              {
                key: "operations",
                label: "Détail opérations",
                render: r => {
                  const ops = r.operations ?? [];
                  return (
                    <div className="overflow-x-auto">
                      <table className="text-xs w-full border-collapse">
                        <thead>
                          <tr className="border-b border-zinc-700">
                            {["Ordre", "Opération", "Ressource", "Prépa(h)", "Unit.(h)", "Attente(h)"].map(h => (
                              <th key={h} className="text-zinc-500 text-left pb-1 pr-2 font-medium">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {ops.map((op, i) => (
                            <tr key={i} className="border-t border-zinc-800/40">
                              <td className="py-1 pr-2 font-mono text-amber-400/80">{op.ordre}</td>
                              <td className="py-1 pr-2">{op.libelle}</td>
                              <td className="py-1 pr-2 font-mono text-xs text-zinc-400">{op.ressource?.code ?? op.ressource ?? "?"}</td>
                              <td className="py-1 pr-2 font-mono">{Number(op.temps_preparation).toFixed(2)}</td>
                              <td className="py-1 pr-2 font-mono">{Number(op.temps_unitaire).toFixed(2)}</td>
                              <td className="py-1 pr-2 font-mono">{Number(op.temps_attente).toFixed(2)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  );
                },
              },
              { key: "actif", label: "Statut", render: r => <Badge label={r.actif ? "actif" : "inactif"} /> },
            ]}
            rows={data}
            onAction={r => (
              <div className="flex gap-1">
                <Btn variant="secondary" size="xs" onClick={() => openEdit(r)}>Modifier</Btn>
                <Btn variant="danger" size="xs" onClick={() => remove(r._id)}>Supprimer</Btn>
              </div>
            )}
          />
        )}
      </Card>

      {/* ── Create / Edit Modal */}
      <Modal
        open={modal}
        title={editTarget ? "Modifier la gamme" : "Nouvelle gamme de fabrication"}
        onClose={() => setModal(false)}
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <Select
                label="Article (PF/SF) *"
                value={formArticle}
                onChange={e => setFormArticle(e.target.value)}
              >
                <option value="">-- Sélectionner --</option>
                {gammeArticles
                  .filter(a => !alreadyHasGamme.has(a._id) || (editTarget && (editTarget.article?._id ?? editTarget.article) === a._id))
                  .map(a => (
                    <option key={a._id} value={a._id}>{a.code} — {a.libelle} [{a.type}]</option>
                  ))}
              </Select>
            </div>
            <div className="flex items-center gap-2 mt-5">
              <input type="checkbox" id="gamme-actif" checked={formActif} onChange={e => setFormActif(e.target.checked)} className="accent-amber-500" />
              <label htmlFor="gamme-actif" className="text-xs text-zinc-400">Active</label>
            </div>
          </div>

          {/* Operations */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div>
                <p className="text-xs text-zinc-400 font-medium uppercase tracking-wide">Opérations</p>
                <p className="text-xs text-zinc-600">Temps total : <span className="text-amber-400 font-mono">{totalTime(formOps).toFixed(2)}h</span></p>
              </div>
              <Btn variant="secondary" size="xs" onClick={addOp}>+ Opération</Btn>
            </div>

            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {formOps.map((op, i) => (
                <div key={i} className="p-2 bg-zinc-800/50 rounded-lg space-y-2">
                  <div className="overflow-x-auto">
                  <div className="grid grid-cols-12 gap-2 items-end min-w-[420px]">
                    <div className="col-span-1">
                      <Input label={i === 0 ? "Ordre" : ""} type="number" min="1" step="10" value={op.ordre} onChange={e => updateOp(i, "ordre", e.target.value)} />
                    </div>
                    <div className="col-span-4">
                      <Input label={i === 0 ? "Libellé opération *" : ""} value={op.libelle} onChange={e => updateOp(i, "libelle", e.target.value)} placeholder="Ex: Tournage, Soudure…" />
                    </div>
                    <div className="col-span-4">
                      <Select label={i === 0 ? "Ressource *" : ""} value={op.ressource} onChange={e => updateOp(i, "ressource", e.target.value)}>
                        <option value="">-- Ressource --</option>
                        {ressources.map(r => (
                          <option key={r._id} value={r._id}>{r.code} — {r.libelle} [{r.type}]</option>
                        ))}
                      </Select>
                    </div>
                    <div className="col-span-2 flex items-end justify-end pb-0.5">
                      {formOps.length > 1 && (
                        <button onClick={() => removeOp(i)} className="text-red-400 hover:text-red-300 text-xl leading-none">×</button>
                      )}
                    </div>
                  </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <Input label="Temps prépa. (h)" type="number" min="0" step="0.25" value={op.temps_preparation} onChange={e => updateOp(i, "temps_preparation", e.target.value)} />
                    <Input label="Temps unitaire (h)" type="number" min="0" step="0.25" value={op.temps_unitaire} onChange={e => updateOp(i, "temps_unitaire", e.target.value)} />
                    <Input label="Temps attente (h)" type="number" min="0" step="0.25" value={op.temps_attente} onChange={e => updateOp(i, "temps_attente", e.target.value)} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="flex gap-2 mt-4">
          <Btn onClick={submit}>{editTarget ? "Enregistrer" : "Créer gamme"}</Btn>
          <Btn variant="secondary" onClick={() => setModal(false)}>Annuler</Btn>
        </div>
      </Modal>
    </div>
  );
}
