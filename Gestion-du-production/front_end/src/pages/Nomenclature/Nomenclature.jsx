import { useEffect, useState } from "react";
import useAxiosPrivate from "../../api/useAxiosPrivate";
import { fmt } from "../../components/ui/Fmt";
import { PageHeader, Modal } from "../../components/ui/Layout";
import { Card } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";
import { Table } from "../../components/ui/Table";
import { Badge } from "../../components/ui/Badge";
import { Btn, Input, Select } from "../../components/ui/Form";
import { useKeycloak } from "@react-keycloak/web";

const EMPTY_COMPOSANT = { article: "", quantite: 1, unite: "U", taux_rebut: 0, niveau: 1 };

export default function Nomenclatures() {
  const axiosPrivate = useAxiosPrivate();
  const { keycloak, initialized } = useKeycloak();

  const [data, setData] = useState([]);
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editTarget, setEditTarget] = useState(null); // null = create, object = edit

  // Form state
  const [formParent, setFormParent] = useState("");
  const [formComposants, setFormComposants] = useState([{ ...EMPTY_COMPOSANT }]);
  const [formDate, setFormDate] = useState(new Date().toISOString().slice(0, 10));
  const [formActif, setFormActif] = useState(true);

  const fetch = async () => {
    setLoading(true);
    try {
      const res = await axiosPrivate.get("/api/nomenclatures");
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

  useEffect(() => {
    if (!initialized || !keycloak.authenticated) return;
    fetch();
    fetchArticles();
  }, [initialized, keycloak.authenticated]);

  const openCreate = () => {
    setEditTarget(null);
    setFormParent("");
    setFormComposants([{ ...EMPTY_COMPOSANT }]);
    setFormDate(new Date().toISOString().slice(0, 10));
    setFormActif(true);
    setModal(true);
  };

  const openEdit = (nom) => {
    setEditTarget(nom);
    setFormParent(nom.article_parent?._id ?? nom.article_parent);
    setFormComposants(nom.composants.map(c => ({
      article: c.article?._id ?? c.article,
      quantite: c.quantite,
      unite: c.unite,
      taux_rebut: c.taux_rebut ?? 0,
      niveau: c.niveau ?? 1,
    })));
    setFormDate(nom.date_application ? nom.date_application.slice(0, 10) : new Date().toISOString().slice(0, 10));
    setFormActif(nom.actif);
    setModal(true);
  };

  const addComposant = () => setFormComposants([...formComposants, { ...EMPTY_COMPOSANT }]);
  const removeComposant = (i) => setFormComposants(formComposants.filter((_, idx) => idx !== i));
  const updateComposant = (i, field, val) => {
    const updated = [...formComposants];
    updated[i] = { ...updated[i], [field]: val };
    setFormComposants(updated);
  };

  const submit = async () => {
    if (!formParent) return alert("Sélectionnez l'article parent.");
    if (formComposants.some(c => !c.article || c.quantite <= 0)) {
      return alert("Chaque composant doit avoir un article et une quantité > 0.");
    }
    const body = {
      article_parent: formParent,
      composants: formComposants.map(c => ({
        article: c.article,
        quantite: Number(c.quantite),
        unite: c.unite,
        taux_rebut: Number(c.taux_rebut),
        niveau: Number(c.niveau),
      })),
      date_application: formDate,
      actif: formActif,
    };
    try {
      if (editTarget) {
        await axiosPrivate.put(`/api/nomenclatures/${editTarget._id}`, body);
      } else {
        await axiosPrivate.post("/api/nomenclatures", body);
      }
      setModal(false);
      fetch();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  const remove = async (id) => {
    if (!confirm("Supprimer cette nomenclature ?")) return;
    try {
      await axiosPrivate.delete(`/api/nomenclatures/${id}`);
      fetch();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  // Articles usable as components (exclude selected parent)
  const composantArticles = articles.filter(a => a._id !== formParent);
  // Articles usable as parent (only PF/SF)
  const parentArticles = articles.filter(a => a.type === "PF" || a.type === "SF");

  return (
    <div className="space-y-4">
      <PageHeader
        title="Nomenclatures (BOM)"
        subtitle="Arbre de décomposition des produits"
        action={<Btn onClick={openCreate}>+ Nouvelle nomenclature</Btn>}
      />

      <Card>
        {loading ? (
          <Spinner />
        ) : (
          <Table
            columns={[
              {
                key: "article_parent",
                label: "Article parent",
                render: r => (
                  <div>
                    <span className="font-mono text-amber-400 text-xs">{r.article_parent?.code}</span>
                    <div className="text-sm">{r.article_parent?.libelle}</div>
                  </div>
                ),
              },
              {
                key: "composants",
                label: "Composants",
                render: r => {
                  const comps = r.composants ?? [];
                  if (!comps.length) return <span className="text-zinc-600">Aucun</span>;
                  return (
                    <div className="space-y-1">
                      <span className="text-xs text-zinc-500">{comps.length} composant(s)</span>
                      <div className="overflow-x-auto">
                        <table className="text-xs w-full border-collapse">
                          <thead>
                            <tr className="border-b border-zinc-700">
                              {["Code", "Article", "Qté", "Unité", "Rebut%"].map(h => (
                                <th key={h} className="text-zinc-500 text-left pb-1 pr-2 font-medium">{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {comps.map((c, i) => (
                              <tr key={i} className="border-t border-zinc-800/40">
                                <td className="py-1 pr-2 font-mono text-amber-400/80">{c.article?.code ?? "?"}</td>
                                <td className="py-1 pr-2">{c.article?.libelle ?? "—"}</td>
                                <td className="py-1 pr-2 font-mono">{c.quantite}</td>
                                <td className="py-1 pr-2 text-zinc-500">{c.unite}</td>
                                <td className="py-1 pr-2 text-zinc-500">{c.taux_rebut ?? 0}%</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  );
                },
              },
              { key: "date_application", label: "Date application", render: r => fmt.date(r.date_application) },
              { key: "version", label: "Version", render: r => <span className="font-mono text-xs text-zinc-500">{r.version ?? "1"}</span> },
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
        title={editTarget ? "Modifier la nomenclature" : "Nouvelle nomenclature"}
        onClose={() => setModal(false)}
      >
        <div className="space-y-4">
          {/* Parent */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Article parent (PF/SF) *"
              value={formParent}
              onChange={e => setFormParent(e.target.value)}
            >
              <option value="">-- Sélectionner --</option>
              {parentArticles.map(a => (
                <option key={a._id} value={a._id}>{a.code} — {a.libelle} [{a.type}]</option>
              ))}
            </Select>
            <Input
              label="Date d'application"
              type="date"
              value={formDate}
              onChange={e => setFormDate(e.target.value)}
            />
          </div>

          {/* Composants */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs text-zinc-400 font-medium uppercase tracking-wide">Composants</p>
              <Btn variant="secondary" size="xs" onClick={addComposant}>+ Composant</Btn>
            </div>
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {formComposants.map((c, i) => (
                <div key={i} className="overflow-x-auto">
                <div className="grid grid-cols-12 gap-2 items-end p-2 bg-zinc-800/50 rounded-lg min-w-[520px]">
                  <div className="col-span-4">
                    <Select label={i === 0 ? "Article *" : ""} value={c.article} onChange={e => updateComposant(i, "article", e.target.value)}>
                      <option value="">-- Article --</option>
                      {composantArticles.map(a => (
                        <option key={a._id} value={a._id}>{a.code} — {a.libelle} [{a.type}]</option>
                      ))}
                    </Select>
                  </div>
                  <div className="col-span-2">
                    <Input label={i === 0 ? "Quantité" : ""} type="number" min="0.001" step="0.001" value={c.quantite} onChange={e => updateComposant(i, "quantite", e.target.value)} />
                  </div>
                  <div className="col-span-2">
                    <Select label={i === 0 ? "Unité" : ""} value={c.unite} onChange={e => updateComposant(i, "unite", e.target.value)}>
                      {["U", "Kg", "L", "m", "m²", "m³", "h"].map(u => <option key={u} value={u}>{u}</option>)}
                    </Select>
                  </div>
                  <div className="col-span-2">
                    <Input label={i === 0 ? "Rebut (%)" : ""} type="number" min="0" max="100" step="0.1" value={c.taux_rebut} onChange={e => updateComposant(i, "taux_rebut", e.target.value)} />
                  </div>
                  <div className="col-span-1">
                    <Input label={i === 0 ? "Niv." : ""} type="number" min="1" max="9" value={c.niveau} onChange={e => updateComposant(i, "niveau", e.target.value)} />
                  </div>
                  <div className="col-span-1 flex justify-end pb-0.5">
                    {formComposants.length > 1 && (
                      <button onClick={() => removeComposant(i)} className="text-red-400 hover:text-red-300 text-xl leading-none">×</button>
                    )}
                  </div>
                </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input type="checkbox" id="actif" checked={formActif} onChange={e => setFormActif(e.target.checked)} className="accent-amber-500" />
            <label htmlFor="actif" className="text-xs text-zinc-400">Nomenclature active</label>
          </div>
        </div>
        <div className="flex gap-2 mt-4">
          <Btn onClick={submit}>{editTarget ? "Enregistrer" : "Créer nomenclature"}</Btn>
          <Btn variant="secondary" onClick={() => setModal(false)}>Annuler</Btn>
        </div>
      </Modal>
    </div>
  );
}
