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
  fournisseur_nom: "",
  fournisseur_code: "",
  fournisseur_contact: "",
  quantite_commandee: 1,
  prix_unitaire: 0,
  date_livraison_prevue: "",
};

export default function OrdresAchat() {
  const axiosPrivate = useAxiosPrivate();
  const { keycloak, initialized } = useKeycloak();

  const [data, setData] = useState([]);
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatut, setFilterStatut] = useState("");
  const [filterText, setFilterText] = useState("");
  const [modal, setModal] = useState(false);
  const [detailModal, setDetailModal] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const fetchData = async () => {
    setLoading(true);
    try {
      const q = filterStatut ? `?statut=${filterStatut}` : "";
      const res = await axiosPrivate.get(`/api/oa${q}`);
      setData(Array.isArray(res.data) ? res.data : res.data.data ?? []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchArticles = async () => {
    try {
      // OAs are for raw materials (MP) primarily, but can be any type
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
    fetchData();
  }, [initialized, keycloak.authenticated, filterStatut]);

  // Pre-fill fournisseur from article's default supplier
  const onSelectArticle = (articleId) => {
    const article = articles.find(a => a._id === articleId);
    setForm(f => ({
      ...f,
      article: articleId,
      fournisseur_nom: article?.fournisseur_principal ?? "",
      prix_unitaire: article?.cout_unitaire ?? 0,
    }));
  };

  const openModal = () => {
    setForm(EMPTY_FORM);
    setModal(true);
  };

  const submit = async () => {
    if (!form.article || !form.fournisseur_nom || !form.quantite_commandee || !form.date_livraison_prevue) {
      return alert("Veuillez remplir : article, fournisseur, quantité et date de livraison prévue.");
    }
    try {
      await axiosPrivate.post("/api/oa", {
        article: form.article,
        fournisseur: {
          nom: form.fournisseur_nom,
          code: form.fournisseur_code,
          contact: form.fournisseur_contact,
        },
        quantite_commandee: Number(form.quantite_commandee),
        prix_unitaire: Number(form.prix_unitaire),
        date_livraison_prevue: form.date_livraison_prevue,
      });
      setModal(false);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  const doAction = async (id, action) => {
    try {
      await axiosPrivate.patch(`/api/oa/${id}/${action}`);
      fetchData();
      if (detailModal?._id === id) setDetailModal(null);
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  const rows = data.filter(r => {
    const txt = filterText.toLowerCase();
    return !txt || r.numero?.toLowerCase().includes(txt) || r.article?.libelle?.toLowerCase().includes(txt) || r.fournisseur?.nom?.toLowerCase().includes(txt);
  });

  // Totals
  const totalMontant = rows.reduce((s, r) => s + (r.montant_total ?? 0), 0);
  const totalEnAttente = rows.filter(r => r.statut === "propose" || r.statut === "confirme").length;

  if (loading) return <Spinner />;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Ordres d'Achat (OA)"
        subtitle="Commandes fournisseurs et approvisionnements"
        action={<Btn onClick={openModal}>+ Nouvel OA</Btn>}
      />

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          { label: "Total OA affichés", value: rows.length, color: "text-zinc-200" },
          { label: "En attente / confirmés", value: totalEnAttente, color: "text-amber-400" },
          { label: "Montant total", value: fmt.euro(totalMontant), color: "text-emerald-400" },
        ].map(s => (
          <Card key={s.label} className="p-4">
            <p className="text-xs text-zinc-500">{s.label}</p>
            <p className={`text-xl font-semibold font-mono mt-1 ${s.color}`}>{s.value}</p>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="flex-1 min-w-[200px]">
          <Input
            placeholder="Rechercher par N°, article ou fournisseur…"
            value={filterText}
            onChange={e => setFilterText(e.target.value)}
          />
        </div>
        <Select value={filterStatut} onChange={e => setFilterStatut(e.target.value)}>
          <option value="">Tous les statuts</option>
          <option value="propose">Proposés (CBN)</option>
          <option value="confirme">Confirmés</option>
          <option value="en_cours">En cours</option>
          <option value="partiellement_recu">Partiellement reçu</option>
          <option value="recu">Reçus</option>
        </Select>
      </div>

      <Card>
        <Table
          columns={[
            { key: "numero", label: "N° OA", render: r => <span className="font-mono text-amber-400 text-xs">{r.numero}</span> },
            { key: "article", label: "Article", render: r => <div><div className="font-mono text-xs text-zinc-400">{r.article?.code}</div><div className="text-sm">{r.article?.libelle}</div></div> },
            { key: "fournisseur", label: "Fournisseur", render: r => r.fournisseur?.nom ?? "—" },
            { key: "quantite_commandee", label: "Qté cmd.", render: r => <span className="font-mono">{fmt.num(r.quantite_commandee)}</span> },
            { key: "quantite_recue", label: "Reçu", render: r => <span className="font-mono text-emerald-400">{fmt.num(r.quantite_recue ?? 0)}</span> },
            { key: "prix_unitaire", label: "Prix/u", render: r => fmt.euro(r.prix_unitaire) },
            { key: "montant_total", label: "Montant", render: r => <span className="font-semibold">{fmt.euro(r.montant_total)}</span> },
            { key: "date_livraison_prevue", label: "Livraison prévue", render: r => {
              const d = r.date_livraison_prevue ? new Date(r.date_livraison_prevue) : null;
              const late = d && d < new Date() && r.statut !== "recu" && r.statut !== "annule";
              return d ? <span className={late ? "text-red-400 font-mono text-xs" : ""}>{fmt.date(d)}{late ? " ⚠" : ""}</span> : <span className="text-zinc-600">—</span>;
            }},
            { key: "statut", label: "Statut", render: r => <Badge label={r.statut} /> },
            { key: "origine", label: "Origine", render: r => <span className="text-xs text-zinc-500">{r.origine ?? "manuel"}</span> },
            { key: "of_ref", label: "OF lié", render: r => r.of_ref?.length > 0 ? <span className="text-xs font-mono text-blue-400">{r.of_ref.map(o => o.numero ?? o).join(", ")}</span> : <span className="text-zinc-600">—</span> },
          ]}
          rows={rows}
          onAction={r => (
            <div className="flex gap-1 flex-wrap">
              <Btn variant="ghost" size="xs" onClick={() => setDetailModal(r)}>Détail</Btn>
              {r.statut === "propose" && (
                <Btn variant="success" size="xs" onClick={() => doAction(r._id, "confirmer")}>Confirmer</Btn>
              )}
              {(r.statut === "propose" || r.statut === "confirme") && (
                <Btn variant="danger" size="xs" onClick={() => doAction(r._id, "annuler")}>Annuler</Btn>
              )}
            </div>
          )}
        />
      </Card>

      {/* ── Create Modal */}
      <Modal open={modal} title="Nouvel Ordre d'Achat" onClose={() => setModal(false)}>
        <div className="space-y-3">
          <Select
            label="Article *"
            value={form.article}
            onChange={e => onSelectArticle(e.target.value)}
          >
            <option value="">-- Sélectionner un article --</option>
            {articles.map(a => (
              <option key={a._id} value={a._id}>{a.code} — {a.libelle} [{a.type}]</option>
            ))}
          </Select>

          <div>
            <p className="text-xs text-zinc-400 font-medium mb-2">Fournisseur</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <Input label="Nom fournisseur *" value={form.fournisseur_nom} onChange={e => setForm(f => ({ ...f, fournisseur_nom: e.target.value }))} />
              <Input label="Code fournisseur" value={form.fournisseur_code} onChange={e => setForm(f => ({ ...f, fournisseur_code: e.target.value }))} />
              <Input label="Contact" value={form.fournisseur_contact} onChange={e => setForm(f => ({ ...f, fournisseur_contact: e.target.value }))} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Quantité commandée *"
              type="number"
              min="1"
              value={form.quantite_commandee}
              onChange={e => setForm(f => ({ ...f, quantite_commandee: e.target.value }))}
            />
            <Input
              label="Prix unitaire (€)"
              type="number"
              min="0"
              step="0.01"
              value={form.prix_unitaire}
              onChange={e => setForm(f => ({ ...f, prix_unitaire: e.target.value }))}
            />
            <Input
              label="Livraison prévue *"
              type="date"
              value={form.date_livraison_prevue}
              onChange={e => setForm(f => ({ ...f, date_livraison_prevue: e.target.value }))}
            />
          </div>

          {form.quantite_commandee > 0 && form.prix_unitaire > 0 && (
            <div className="text-right text-sm text-zinc-300">
              Total estimé : <span className="font-semibold text-amber-400">{fmt.euro(Number(form.quantite_commandee) * Number(form.prix_unitaire))}</span>
            </div>
          )}

          <p className="text-xs text-zinc-500">* Le numéro OA est généré automatiquement (OA-YYYY-#####).</p>
        </div>
        <div className="flex gap-2 mt-4">
          <Btn onClick={submit}>Créer OA</Btn>
          <Btn variant="secondary" onClick={() => setModal(false)}>Annuler</Btn>
        </div>
      </Modal>

      {/* ── Detail Modal */}
      {detailModal && (
        <Modal open={!!detailModal} title={`OA — ${detailModal.numero}`} onClose={() => setDetailModal(null)}>
          <div className="space-y-3 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div><span className="text-zinc-500">Article :</span> <span>{detailModal.article?.code} — {detailModal.article?.libelle}</span></div>
              <div><span className="text-zinc-500">Statut :</span> <Badge label={detailModal.statut} /></div>
              <div><span className="text-zinc-500">Fournisseur :</span> <span>{detailModal.fournisseur?.nom}</span></div>
              <div><span className="text-zinc-500">Contact :</span> <span className="text-zinc-400">{detailModal.fournisseur?.contact ?? "—"}</span></div>
              <div><span className="text-zinc-500">Qté commandée :</span> <span className="font-mono">{fmt.num(detailModal.quantite_commandee)}</span></div>
              <div><span className="text-zinc-500">Qté reçue :</span> <span className="font-mono text-emerald-400">{fmt.num(detailModal.quantite_recue ?? 0)}</span></div>
              <div><span className="text-zinc-500">Prix unit. :</span> <span>{fmt.euro(detailModal.prix_unitaire)}</span></div>
              <div><span className="text-zinc-500">Montant total :</span> <span className="font-semibold text-amber-400">{fmt.euro(detailModal.montant_total)}</span></div>
              <div><span className="text-zinc-500">Livraison prévue :</span> <span>{fmt.date(detailModal.date_livraison_prevue)}</span></div>
              <div><span className="text-zinc-500">Livraison réelle :</span> <span>{detailModal.date_livraison_reelle ? fmt.date(detailModal.date_livraison_reelle) : <span className="text-zinc-600">—</span>}</span></div>
              <div><span className="text-zinc-500">Origine :</span> <span className="text-xs text-zinc-400">{detailModal.origine ?? "manuel"}</span></div>
            </div>
            <div className="flex gap-2 pt-2">
              {detailModal.statut === "propose" && (
                <Btn variant="success" size="xs" onClick={() => doAction(detailModal._id, "confirmer")}>Confirmer</Btn>
              )}
              {(detailModal.statut === "propose" || detailModal.statut === "confirme") && (
                <Btn variant="danger" size="xs" onClick={() => doAction(detailModal._id, "annuler")}>Annuler</Btn>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
