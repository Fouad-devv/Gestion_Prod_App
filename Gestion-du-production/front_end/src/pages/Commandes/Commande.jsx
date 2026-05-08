import { useEffect, useState } from "react";
import useAxiosPrivate from "../../api/useAxiosPrivate.js";
import { PageHeader, Modal } from "../../components/ui/Layout";
import { Card } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";
import { Table } from "../../components/ui/Table";
import { Badge } from "../../components/ui/Badge";
import { Btn, Input, Select } from "../../components/ui/Form";
import { fmt } from "../../components/ui/Fmt";
import { useKeycloak } from "@react-keycloak/web";

const EMPTY_CLIENT = { nom: "", code: "", contact: "" };
const EMPTY_LIGNE = { article: "", quantite: 1, prix_unitaire: 0, date_livraison_souhaitee: "" };

// ISO week number from a date
function getISOWeek(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 3 - (d.getDay() + 6) % 7);
  const week1 = new Date(d.getFullYear(), 0, 4);
  return {
    semaine: 1 + Math.round(((d.getTime() - week1.getTime()) / 86400000 - 3 + (week1.getDay() + 6) % 7) / 7),
    annee: d.getFullYear(),
  };
}

export default function Commandes() {
  const axiosPrivate = useAxiosPrivate();
  const { keycloak, initialized } = useKeycloak();

  const [commandes, setCommandes] = useState([]);
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [filterStatut, setFilterStatut] = useState("");
  const [filterText, setFilterText] = useState("");
  const [modal, setModal] = useState(false);
  const [detailModal, setDetailModal] = useState(null);
  const [pdpModal, setPdpModal] = useState(null); // commande to send to PDP
  const [pdpSending, setPdpSending] = useState(false);

  const [client, setClient] = useState(EMPTY_CLIENT);
  const [lignes, setLignes] = useState([{ ...EMPTY_LIGNE }]);
  const [dateCmde, setDateCmde] = useState(new Date().toISOString().slice(0, 10));
  const [dateLivSouhaitee, setDateLivSouhaitee] = useState("");

  const fetchCommandes = async () => {
    setLoading(true);
    try {
      const q = filterStatut ? `?statut=${filterStatut}` : "";
      const res = await axiosPrivate.get(`/api/commandes${q}`);
      setCommandes(Array.isArray(res.data) ? res.data : res.data.data ?? []);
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
    fetchCommandes();
  }, [initialized, keycloak.authenticated, filterStatut]);

  const showToast = (msg, color = "emerald") => {
    setToast({ msg, color });
    setTimeout(() => setToast(null), 3500);
  };

  const addLigne = () => setLignes([...lignes, { ...EMPTY_LIGNE }]);
  const removeLigne = (i) => setLignes(lignes.filter((_, idx) => idx !== i));
  const updateLigne = (i, field, val) => {
    const updated = [...lignes];
    updated[i] = { ...updated[i], [field]: val };
    setLignes(updated);
  };

  const totalCommande = () =>
    lignes.reduce((sum, l) => sum + (Number(l.quantite) || 0) * (Number(l.prix_unitaire) || 0), 0);

  const openModal = () => {
    setClient(EMPTY_CLIENT);
    setLignes([{ ...EMPTY_LIGNE }]);
    setDateCmde(new Date().toISOString().slice(0, 10));
    setDateLivSouhaitee("");
    setModal(true);
  };

  const submit = async () => {
    if (!client.nom || lignes.some(l => !l.article || !l.quantite)) {
      return alert("Veuillez remplir le client et toutes les lignes de commande.");
    }
    try {
      await axiosPrivate.post("/api/commandes", {
        client,
        lignes: lignes.map(l => ({
          article: l.article,
          quantite: Number(l.quantite),
          prix_unitaire: Number(l.prix_unitaire),
          date_livraison_souhaitee: l.date_livraison_souhaitee || undefined,
        })),
        date_commande: dateCmde,
        date_livraison_souhaitee: dateLivSouhaitee || undefined,
      });
      setModal(false);
      showToast("Commande créée ✓");
      fetchCommandes();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  const doAction = async (id, action) => {
    try {
      await axiosPrivate.patch(`/api/commandes/${id}/${action}`);
      showToast(action === "confirmer" ? "Commande confirmée ✓" : "Commande annulée");
      await fetchCommandes();
      if (detailModal?._id === id) setDetailModal(null);
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  // Build preview lines for "Envoyer au PDP" modal
  const buildPdpPreview = (commande) => {
    const fallbackDate = commande.date_livraison_souhaitee;
    return (commande.lignes ?? []).map(l => {
      const dateStr = l.date_livraison_souhaitee || fallbackDate;
      const week = dateStr ? getISOWeek(dateStr) : null;
      return {
        articleId: l.article?._id ?? l.article,
        articleLibelle: l.article?.libelle ?? l.article,
        articleCode: l.article?.code ?? "?",
        quantite: l.quantite,
        dateStr,
        week, // { semaine, annee } or null
      };
    });
  };

  const sendToPDP = async () => {
    const preview = buildPdpPreview(pdpModal);
    const invalid = preview.filter(p => !p.week || !p.articleId);
    if (invalid.length > 0) {
      return alert("Certaines lignes n'ont pas de date de livraison — impossible de calculer la semaine PDP.");
    }
    setPdpSending(true);
    let errors = [];
    for (const p of preview) {
      try {
        await axiosPrivate.post("/api/pdp/push-besoin", {
          article: p.articleId,
          annee: p.week.annee,
          semaine: p.week.semaine,
          quantite: p.quantite,
        });
      } catch (err) {
        errors.push(`${p.articleCode}: ${err.response?.data?.message || err.message}`);
      }
    }
    setPdpSending(false);
    setPdpModal(null);
    if (errors.length > 0) {
      alert("Erreurs:\n" + errors.join("\n"));
    } else {
      showToast(`${preview.length} ligne(s) envoyée(s) au PDP ✓`);
    }
  };

  const rows = commandes.filter((c) => {
    const txt = filterText.toLowerCase();
    return !txt || c.numero?.toLowerCase().includes(txt) || c.client?.nom?.toLowerCase().includes(txt);
  });

  return (
    <div className="space-y-4">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-lg shadow-lg text-sm font-medium border
          ${toast.color === "emerald"
            ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
            : "bg-red-500/20 text-red-300 border-red-500/40"}`}>
          {toast.msg}
        </div>
      )}

      <PageHeader
        title="Commandes Clients"
        subtitle="Gestion des commandes et livraisons"
        action={<Btn onClick={openModal}>+ Nouvelle commande</Btn>}
      />

      <div className="flex gap-3 flex-wrap">
        <div className="flex-1 min-w-[200px]">
          <Input
            placeholder="Rechercher par N° ou client…"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
          />
        </div>
        <Select value={filterStatut} onChange={(e) => setFilterStatut(e.target.value)}>
          <option value="">Tous les statuts</option>
          <option value="brouillon">Brouillon</option>
          <option value="confirmee">Confirmée</option>
          <option value="en_cours">En cours</option>
          <option value="livree">Livrée</option>
          <option value="annulee">Annulée</option>
        </Select>
      </div>

      <Card>
        {loading && <div className="p-8 flex justify-center"><Spinner /></div>}
        <Table
          columns={[
            { key: "numero", label: "N° Commande", render: r => <span className="font-mono text-amber-400 text-xs">{r.numero}</span> },
            { key: "client", label: "Client", render: r => <div><div className="text-sm">{r.client?.nom}</div><div className="text-xs text-zinc-500">{r.client?.code}</div></div> },
            { key: "date_commande", label: "Date cmde", render: r => fmt.date(r.date_commande) },
            { key: "date_livraison_souhaitee", label: "Livraison souhaitée", render: r => r.date_livraison_souhaitee ? fmt.date(r.date_livraison_souhaitee) : <span className="text-zinc-600">—</span> },
            { key: "lignes", label: "Lignes", render: r => <span className="font-mono text-xs">{r.lignes?.length ?? 0}</span> },
            { key: "montant_total", label: "Montant", render: r => <span className="font-semibold">{fmt.euro(r.montant_total)}</span> },
            { key: "statut", label: "Statut", render: r => <Badge label={r.statut} /> },
          ]}
          rows={rows}
          onAction={(r) => (
            <div className="flex gap-1 flex-wrap">
              <Btn variant="ghost" size="xs" onClick={() => setDetailModal(r)}>Détail</Btn>
              {r.statut === "brouillon" && (
                <Btn variant="success" size="xs" onClick={() => doAction(r._id, "confirmer")}>Confirmer</Btn>
              )}
              {r.statut === "confirmee" && (
                <Btn variant="secondary" size="xs" onClick={() => setPdpModal(r)}>→ PDP</Btn>
              )}
              {(r.statut === "brouillon" || r.statut === "confirmee") && (
                <Btn variant="danger" size="xs" onClick={() => doAction(r._id, "annuler")}>Annuler</Btn>
              )}
            </div>
          )}
        />
      </Card>

      {/* ── Create Modal */}
      <Modal open={modal} title="Nouvelle Commande Client" onClose={() => setModal(false)}>
        <div className="space-y-4">
          <div>
            <p className="text-xs text-zinc-400 font-medium uppercase tracking-wide mb-2">Informations client</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <Input label="Nom client *" value={client.nom} onChange={e => setClient({ ...client, nom: e.target.value })} />
              <Input label="Code client" value={client.code} onChange={e => setClient({ ...client, code: e.target.value })} />
              <Input label="Contact" value={client.contact} onChange={e => setClient({ ...client, contact: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <Input label="Date commande" type="date" value={dateCmde} onChange={e => setDateCmde(e.target.value)} />
            <Input label="Livraison souhaitée (globale)" type="date" value={dateLivSouhaitee} onChange={e => setDateLivSouhaitee(e.target.value)} />
          </div>
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs text-zinc-400 font-medium uppercase tracking-wide">Lignes de commande</p>
              <Btn variant="secondary" size="xs" onClick={addLigne}>+ Ligne</Btn>
            </div>
            <div className="space-y-2">
              {lignes.map((l, i) => (
                <div key={i} className="grid grid-cols-2 sm:grid-cols-12 gap-2 items-end p-2 bg-zinc-800/50 rounded-lg">
                  <div className="col-span-2 sm:col-span-4">
                    <Select label={i === 0 ? "Article *" : ""} value={l.article} onChange={e => updateLigne(i, "article", e.target.value)}>
                      <option value="">-- Article --</option>
                      {articles.map(a => <option key={a._id} value={a._id}>{a.code} — {a.libelle}</option>)}
                    </Select>
                  </div>
                  <div className="col-span-1 sm:col-span-2">
                    <Input label={i === 0 ? "Quantité *" : ""} type="number" min="1" value={l.quantite} onChange={e => updateLigne(i, "quantite", e.target.value)} />
                  </div>
                  <div className="col-span-1 sm:col-span-2">
                    <Input label={i === 0 ? "Prix/u (€)" : ""} type="number" min="0" step="0.01" value={l.prix_unitaire} onChange={e => updateLigne(i, "prix_unitaire", e.target.value)} />
                  </div>
                  <div className="col-span-1 sm:col-span-3">
                    <Input label={i === 0 ? "Date livraison ligne" : ""} type="date" value={l.date_livraison_souhaitee} onChange={e => updateLigne(i, "date_livraison_souhaitee", e.target.value)} />
                  </div>
                  <div className="col-span-1 sm:col-span-1 flex justify-end pb-0.5">
                    {lignes.length > 1 && (
                      <button onClick={() => removeLigne(i)} className="text-red-400 hover:text-red-300 text-xl leading-none">×</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <div className="text-right mt-2 text-sm text-zinc-300">
              Total estimé : <span className="font-semibold text-amber-400">{fmt.euro(totalCommande())}</span>
            </div>
          </div>
        </div>
        <div className="flex gap-2 mt-4">
          <Btn onClick={submit}>Créer commande</Btn>
          <Btn variant="secondary" onClick={() => setModal(false)}>Annuler</Btn>
        </div>
      </Modal>

      {/* ── Detail Modal */}
      {detailModal && (
        <Modal open={!!detailModal} title={`Commande — ${detailModal.numero}`} onClose={() => setDetailModal(null)}>
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div><span className="text-zinc-500">Client :</span> <span className="text-zinc-200">{detailModal.client?.nom}</span></div>
              <div><span className="text-zinc-500">Statut :</span> <Badge label={detailModal.statut} /></div>
              <div><span className="text-zinc-500">Date cmde :</span> {fmt.date(detailModal.date_commande)}</div>
              <div><span className="text-zinc-500">Montant :</span> <span className="font-semibold text-amber-400">{fmt.euro(detailModal.montant_total)}</span></div>
            </div>
            <div>
              <p className="text-zinc-400 font-medium text-xs uppercase tracking-wide mb-2">Lignes</p>
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-zinc-700">
                    {["Article", "Qté", "Livrée", "Prix/u", "Total", "Statut ligne"].map(h => (
                      <th key={h} className="text-zinc-500 text-left pb-1 pr-3 font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(detailModal.lignes || []).map((l, i) => (
                    <tr key={i} className="border-t border-zinc-800/50">
                      <td className="py-1.5 pr-3">{l.article?.libelle ?? l.article}</td>
                      <td className="py-1.5 pr-3 font-mono">{l.quantite}</td>
                      <td className="py-1.5 pr-3 font-mono text-emerald-400">{l.quantite_livree ?? 0}</td>
                      <td className="py-1.5 pr-3 font-mono">{fmt.euro(l.prix_unitaire)}</td>
                      <td className="py-1.5 pr-3 font-mono">{fmt.euro((l.quantite || 0) * (l.prix_unitaire || 0))}</td>
                      <td className="py-1.5"><Badge label={l.statut_ligne ?? "en_attente"} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex gap-2 pt-2">
              {detailModal.statut === "brouillon" && (
                <Btn variant="success" size="xs" onClick={() => doAction(detailModal._id, "confirmer")}>Confirmer</Btn>
              )}
              {detailModal.statut === "confirmee" && (
                <Btn variant="secondary" size="xs" onClick={() => { setDetailModal(null); setPdpModal(detailModal); }}>→ Envoyer au PDP</Btn>
              )}
              {(detailModal.statut === "brouillon" || detailModal.statut === "confirmee") && (
                <Btn variant="danger" size="xs" onClick={() => doAction(detailModal._id, "annuler")}>Annuler</Btn>
              )}
            </div>
          </div>
        </Modal>
      )}

      {/* ── Envoyer au PDP Modal */}
      {pdpModal && (
        <Modal open={!!pdpModal} title={`Envoyer au PDP — ${pdpModal.numero}`} onClose={() => setPdpModal(null)}>
          <div className="space-y-3">
            <p className="text-xs text-zinc-400">
              Les quantités ci-dessous seront <span className="text-amber-400 font-medium">ajoutées</span> au besoin brut du PDP
              pour la semaine correspondant à chaque date de livraison.
            </p>

            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-zinc-700">
                  {["Article", "Quantité", "Date livraison", "→ Semaine PDP"].map(h => (
                    <th key={h} className="text-zinc-500 text-left pb-2 pr-3 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {buildPdpPreview(pdpModal).map((p, i) => (
                  <tr key={i} className="border-t border-zinc-800/50">
                    <td className="py-2 pr-3">
                      <span className="font-mono text-amber-400 text-xs">{p.articleCode}</span>
                      <div className="text-zinc-300">{p.articleLibelle}</div>
                    </td>
                    <td className="py-2 pr-3 font-mono text-emerald-400">{p.quantite}</td>
                    <td className="py-2 pr-3 text-zinc-400">
                      {p.dateStr ? fmt.date(p.dateStr) : <span className="text-red-400">⚠ Manquante</span>}
                    </td>
                    <td className="py-2 pr-3">
                      {p.week
                        ? <span className="font-mono bg-amber-500/10 text-amber-400 border border-amber-500/30 px-2 py-0.5 rounded text-xs">S{p.week.semaine}/{p.week.annee}</span>
                        : <span className="text-red-400 text-xs">⚠ Impossible</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="bg-zinc-800/60 border border-zinc-700 rounded-lg p-3 text-xs text-zinc-400">
              <p>• Si le PDP n'existe pas pour un article, il sera créé automatiquement.</p>
              <p>• Si la semaine n'existe pas dans le PDP, elle sera ajoutée.</p>
              <p>• Les valeurs existantes de besoin brut sont <span className="text-amber-400">cumulées</span> (non écrasées).</p>
            </div>
          </div>

          <div className="flex gap-2 mt-4">
            <Btn onClick={sendToPDP} disabled={pdpSending}>
              {pdpSending ? "Envoi…" : "Confirmer envoi au PDP"}
            </Btn>
            <Btn variant="secondary" onClick={() => setPdpModal(null)}>Annuler</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}
