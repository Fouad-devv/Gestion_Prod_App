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

const EMPTY_FORM = {
  article: "",
  quantite_lancee: 1,
  date_lancement: new Date().toISOString().slice(0, 10),
  date_fin_prevue: "",
  priorite: 5,
  observations: "",
};

export default function OFs() {
  const axiosPrivate = useAxiosPrivate();
  const { keycloak, initialized } = useKeycloak();

  const [ofs, setOfs] = useState([]);
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [detailModal, setDetailModal] = useState(null); // OF object for detail view
  const [avancementModal, setAvancementModal] = useState(null); // OF object
  const [filterStatut, setFilterStatut] = useState("");
  const [filterText, setFilterText] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [avForm, setAvForm] = useState({ quantite_realisee: 0, cout_realise: 0 });
  const [submitting, setSubmitting] = useState(false);

  const fetchOFs = async () => {
    setLoading(true);
    try {
      const q = filterStatut ? `?statut=${filterStatut}` : "";
      const res = await axiosPrivate.get(`/api/of${q}`);
      setOfs(Array.isArray(res.data) ? res.data : res.data.data ?? []);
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
    fetchArticles();
  }, [initialized, keycloak.authenticated]);

  useEffect(() => {
    if (!initialized || !keycloak.authenticated) return;
    fetchOFs();
  }, [initialized, keycloak.authenticated, filterStatut]);

  const submit = async () => {
    if (!form.article || !form.quantite_lancee || !form.date_lancement || !form.date_fin_prevue) {
      return alert("Veuillez remplir tous les champs obligatoires !");
    }
    if (submitting) return;
    setSubmitting(true);
    try {
      await axiosPrivate.post("/api/of", form);
      await fetchOFs();
      setModal(false);
      setForm(EMPTY_FORM);
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const doAction = async (id, action) => {
    try {
      await axiosPrivate.patch(`/api/of/${id}/${action}`);
      fetchOFs();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  const submitAvancement = async () => {
    try {
      await axiosPrivate.patch(`/api/of/${avancementModal._id}/avancement`, avForm);
      setAvancementModal(null);
      fetchOFs();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  const rows = ofs.filter((of) => {
    const txt = filterText.toLowerCase();
    return (
      !txt ||
      of.numero?.toLowerCase().includes(txt) ||
      of.article?.libelle?.toLowerCase().includes(txt) ||
      of.article?.code?.toLowerCase().includes(txt)
    );
  });

  if (loading) return <Spinner />;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Ordres de Fabrication"
        subtitle="Planification et suivi des OFs"
        action={<Btn onClick={() => { setForm(EMPTY_FORM); setModal(true); }}>+ Nouvel OF</Btn>}
      />

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="flex-1 min-w-[200px]">
          <Input
            placeholder="Rechercher par N° OF ou article…"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
          />
        </div>
        <Select value={filterStatut} onChange={(e) => setFilterStatut(e.target.value)}>
          <option value="">Tous les statuts</option>
          <option value="planifie">Planifié</option>
          <option value="lance">Lancé</option>
          <option value="en_cours">En cours</option>
          <option value="termine">Terminé</option>
          <option value="annule">Annulé</option>
        </Select>
      </div>

      <Card>
        <Table
          columns={[
            { key: "numero", label: "N° OF", render: (r) => <span className="font-mono text-amber-400 text-xs">{r.numero}</span> },
            { key: "article", label: "Article", render: (r) => <div><div className="font-mono text-xs text-zinc-400">{r.article?.code}</div><div className="text-sm">{r.article?.libelle}</div></div> },
            { key: "quantite_lancee", label: "Qté lancée", render: (r) => <span className="font-mono">{fmt.num(r.quantite_lancee)}</span> },
            { key: "taux_avancement", label: "Avancement", render: (r) => {
              const pct = r.taux_avancement ?? (r.quantite_lancee > 0 ? Math.round((r.quantite_realisee / r.quantite_lancee) * 100) : 0);
              return (
                <div className="flex items-center gap-2">
                  <div className="w-20 bg-zinc-700 rounded-full h-1.5">
                    <div className="bg-amber-500 h-1.5 rounded-full" style={{ width: `${Math.min(pct, 100)}%` }} />
                  </div>
                  <span className="text-xs text-zinc-400">{pct}%</span>
                </div>
              );
            }},
            { key: "date_lancement", label: "Lancement", render: (r) => fmt.date(r.date_lancement) },
            { key: "date_fin_prevue", label: "Fin prévue", render: (r) => fmt.date(r.date_fin_prevue) },
            { key: "statut", label: "Statut", render: (r) => <Badge label={r.statut} /> },
            { key: "priorite", label: "Prio", render: (r) => <span className="text-xs font-mono text-zinc-400">{r.priorite ?? 5}</span> },
          ]}
          rows={rows}
          onAction={(r) => (
            <div className="flex gap-1 flex-wrap">
              <Btn variant="ghost" size="xs" onClick={() => setDetailModal(r)}>Détail</Btn>
              {(!r.operations || r.operations.length === 0) && r.statut !== "annule" && (
                <Btn variant="secondary" size="xs" onClick={() => doAction(r._id, "sync-gamme")}>⟳ Gamme</Btn>
              )}
              {r.statut === "planifie" && (
                <Btn variant="success" size="xs" onClick={() => doAction(r._id, "lancer")}>Lancer</Btn>
              )}
              {(r.statut === "lance" || r.statut === "en_cours") && (
                <Btn variant="secondary" size="xs" onClick={() => { setAvancementModal(r); setAvForm({ quantite_realisee: r.quantite_realisee ?? 0, cout_realise: r.cout_realise ?? 0 }); }}>Avancement</Btn>
              )}
              {(r.statut === "lance" || r.statut === "en_cours") && (
                <Btn variant="primary" size="xs" onClick={() => doAction(r._id, "terminer")}>Terminer</Btn>
              )}
              {(r.statut === "planifie" || r.statut === "lance" || r.statut === "en_cours") && (
                <Btn variant="danger" size="xs" onClick={() => doAction(r._id, "annuler")}>Annuler</Btn>
              )}
            </div>
          )}
        />
      </Card>

      {/* ── Create Modal */}
      <Modal open={modal} title="Nouvel Ordre de Fabrication" onClose={() => setModal(false)}>
        <div className="grid grid-cols-1 gap-3">
          <Select
            label="Article *"
            value={form.article}
            onChange={(e) => setForm({ ...form, article: e.target.value })}
          >
            <option value="">-- Sélectionner un article --</option>
            {articles.map((a) => (
              <option key={a._id} value={a._id}>{a.code} — {a.libelle}</option>
            ))}
          </Select>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Quantité lancée *"
              type="number"
              min="1"
              value={form.quantite_lancee}
              onChange={(e) => setForm({ ...form, quantite_lancee: Number(e.target.value) })}
            />
            <Input
              label="Priorité (1-10)"
              type="number"
              min="1"
              max="10"
              value={form.priorite}
              onChange={(e) => setForm({ ...form, priorite: Number(e.target.value) })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Date lancement *"
              type="date"
              value={form.date_lancement}
              onChange={(e) => setForm({ ...form, date_lancement: e.target.value })}
            />
            <Input
              label="Date fin prévue *"
              type="date"
              value={form.date_fin_prevue}
              onChange={(e) => setForm({ ...form, date_fin_prevue: e.target.value })}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-zinc-400">Observations</label>
            <textarea
              className="bg-zinc-800 border border-zinc-700 text-zinc-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-500 resize-none h-20 placeholder-zinc-600"
              placeholder="Notes ou instructions particulières…"
              value={form.observations}
              onChange={(e) => setForm({ ...form, observations: e.target.value })}
            />
          </div>

          <p className="text-xs text-zinc-500">* Le numéro OF est généré automatiquement (OF-YYYY-#####)</p>
        </div>
        <div className="flex gap-2 mt-4">
          <Btn onClick={submit} disabled={submitting}>{submitting ? "Création…" : "Créer OF"}</Btn>
          <Btn variant="secondary" onClick={() => setModal(false)}>Annuler</Btn>
        </div>
      </Modal>

      {/* ── Detail Modal */}
      {detailModal && (
        <Modal open={!!detailModal} title={`OF — ${detailModal.numero}`} onClose={() => setDetailModal(null)}>
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><span className="text-zinc-500">Article :</span> <span className="text-zinc-200">{detailModal.article?.libelle}</span></div>
              <div><span className="text-zinc-500">Statut :</span> <Badge label={detailModal.statut} /></div>
              <div><span className="text-zinc-500">Qté lancée :</span> <span className="font-mono">{detailModal.quantite_lancee}</span></div>
              <div><span className="text-zinc-500">Qté réalisée :</span> <span className="font-mono text-emerald-400">{detailModal.quantite_realisee ?? 0}</span></div>
              <div><span className="text-zinc-500">Qté rebut :</span> <span className="font-mono text-red-400">{detailModal.quantite_rebut ?? 0}</span></div>
              <div><span className="text-zinc-500">Avancement :</span> <span className="font-mono">{detailModal.taux_avancement ?? 0}%</span></div>
              <div><span className="text-zinc-500">Lancement :</span> {fmt.date(detailModal.date_lancement)}</div>
              <div><span className="text-zinc-500">Fin prévue :</span> {fmt.date(detailModal.date_fin_prevue)}</div>
              {detailModal.date_fin_reelle && <div><span className="text-zinc-500">Fin réelle :</span> {fmt.date(detailModal.date_fin_reelle)}</div>}
              <div><span className="text-zinc-500">Origine :</span> <span className="text-xs text-zinc-400">{detailModal.origine ?? "manuel"}</span></div>
            </div>

            {detailModal.operations?.length > 0 && (
              <div>
                <p className="text-zinc-400 font-medium mb-2 text-xs uppercase tracking-wide">Opérations</p>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-zinc-700">
                        {["Ordre", "Libellé", "Ressource", "Prépa(h)", "Unitaire(h)", "Statut", "Temps réalisé"].map(h => (
                          <th key={h} className="text-zinc-500 text-left pb-1 pr-3 font-medium">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {detailModal.operations.map((op, i) => (
                        <tr key={i} className="border-t border-zinc-800/50">
                          <td className="py-1.5 pr-3 font-mono text-amber-400">{op.ordre}</td>
                          <td className="py-1.5 pr-3">{op.libelle}</td>
                          <td className="py-1.5 pr-3 font-mono text-xs text-zinc-400">{op.ressource?.code ?? op.ressource}</td>
                          <td className="py-1.5 pr-3 font-mono">{op.temps_preparation?.toFixed(2)}</td>
                          <td className="py-1.5 pr-3 font-mono">{op.temps_unitaire?.toFixed(2)}</td>
                          <td className="py-1.5 pr-3"><Badge label={op.statut ?? "en_attente"} /></td>
                          <td className="py-1.5 font-mono text-emerald-400">{op.temps_realise ? `${op.temps_realise}h` : "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* ── Avancement Modal */}
      {avancementModal && (
        <Modal open={!!avancementModal} title={`Avancement — ${avancementModal.numero}`} onClose={() => setAvancementModal(null)}>
          <div className="space-y-3">
            <p className="text-xs text-zinc-500">Quantité lancée : <span className="text-zinc-200 font-mono">{avancementModal.quantite_lancee}</span></p>
            <Input
              label="Quantité réalisée"
              type="number"
              min="0"
              max={avancementModal.quantite_lancee}
              value={avForm.quantite_realisee}
              onChange={(e) => setAvForm({ ...avForm, quantite_realisee: Number(e.target.value) })}
            />
            <Input
              label="Coût réalisé (€)"
              type="number"
              min="0"
              value={avForm.cout_realise}
              onChange={(e) => setAvForm({ ...avForm, cout_realise: Number(e.target.value) })}
            />
          </div>
          <div className="flex gap-2 mt-4">
            <Btn onClick={submitAvancement}>Enregistrer</Btn>
            <Btn variant="secondary" onClick={() => setAvancementModal(null)}>Annuler</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}
