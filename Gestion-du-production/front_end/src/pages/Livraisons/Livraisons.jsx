import { useEffect, useState } from "react";
import useAxiosPrivate from "../../api/useAxiosPrivate";
import { PageHeader, Modal } from "../../components/ui/Layout";
import { Card } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";
import { Btn, Input, Select } from "../../components/ui/Form";
import { fmt } from "../../components/ui/Fmt";

// ── Constants ────────────────────────────────────────────────────────────────
const STATUT_META = {
  prepare:  { label: "Préparé",   cls: "text-amber-400 bg-amber-400/10 border-amber-400/20"   },
  expedie:  { label: "Expédié",   cls: "text-blue-400 bg-blue-400/10 border-blue-400/20"     },
  livre:    { label: "Livré",     cls: "text-emerald-400 bg-emerald-400/10 border-emerald-400/20" },
  retourne: { label: "Retourné",  cls: "text-red-400 bg-red-400/10 border-red-400/20"         },
};

function StatutBadge({ statut }) {
  const m = STATUT_META[statut] ?? { label: statut, cls: "text-zinc-400 bg-zinc-700/40 border-zinc-600" };
  return (
    <span className={`inline-block text-xs font-medium px-2 py-0.5 rounded-full border ${m.cls}`}>
      {m.label}
    </span>
  );
}

// ── Detail panel shown inline below a row ────────────────────────────────────
function LignesDetail({ lignes, commande }) {
  if (!lignes?.length) return <p className="text-zinc-600 text-xs py-2">Aucune ligne.</p>;
  const montant = lignes.reduce((s, l) => {
    const prix = commande?.lignes_prix?.[l.ligne_commande_id] ?? 0;
    return s + l.quantite_livree * prix;
  }, 0);
  return (
    <div className="border border-zinc-700/50 rounded-md overflow-hidden">
      <table className="w-full text-xs">
        <thead>
          <tr className="bg-zinc-800/60 border-b border-zinc-700">
            <th className="text-left px-3 py-2 text-zinc-500 font-medium">Article</th>
            <th className="text-center px-3 py-2 text-zinc-500 font-medium">Qté livrée</th>
          </tr>
        </thead>
        <tbody>
          {lignes.map((l, i) => (
            <tr key={i} className="border-t border-zinc-800/40">
              <td className="px-3 py-2">
                <span className="font-mono text-amber-400">{l.article?.code ?? "—"}</span>
                <span className="text-zinc-400 ml-2">{l.article?.libelle ?? ""}</span>
              </td>
              <td className="px-3 py-2 text-center font-mono text-zinc-200">
                {l.quantite_livree} {l.article?.unite ?? ""}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function Livraisons() {
  const axiosPrivate = useAxiosPrivate();

  const [livraisons, setLivraisons]   = useState([]);
  const [commandes, setCommandes]     = useState([]);
  const [loading, setLoading]         = useState(true);
  const [filterStatut, setFilterStatut] = useState("");
  const [expanded, setExpanded]       = useState(null); // livraison._id

  // Create modal
  const [modal, setModal]             = useState(false);
  const [selCmd, setSelCmd]           = useState(null);   // full commande object
  const [lignesLiv, setLignesLiv]     = useState([]);
  const [transporteur, setTransporteur] = useState("");
  const [numeroSuivi, setNumeroSuivi] = useState("");
  const [loadingCmd, setLoadingCmd]   = useState(false);
  const [saving, setSaving]           = useState(false);

  // ── fetch ─────────────────────────────────────────────────────────────────
  const fetchAll = async () => {
    setLoading(true);
    try {
      const [livRes, cmdRes] = await Promise.all([
        axiosPrivate.get("/api/livraisons"),
        axiosPrivate.get("/api/commandes"),
      ]);
      setLivraisons(livRes.data.data ?? []);
      setCommandes(
        (cmdRes.data.data ?? []).filter(c => ["confirmee", "en_cours"].includes(c.statut))
      );
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  // ── commande selection → build delivery lines ──────────────────────────────
  const onCommandeChange = async (cmdId) => {
    if (!cmdId) { setSelCmd(null); setLignesLiv([]); return; }
    setLoadingCmd(true);
    try {
      const res = await axiosPrivate.get(`/api/commandes/${cmdId}`);
      const full = res.data.data ?? res.data;
      setSelCmd(full);
      const lines = (full.lignes ?? [])
        .filter(l => !["livre", "annule"].includes(l.statut_ligne))
        .map(l => ({
          ligne_commande_id: l._id,
          article:           l.article?._id ?? l.article,
          article_code:      l.article?.code    ?? "—",
          article_libelle:   l.article?.libelle ?? "—",
          article_unite:     l.article?.unite   ?? "",
          prix_unitaire:     l.prix_unitaire    ?? 0,
          quantite_cmd:      l.quantite,
          quantite_deja_livree: l.quantite_livree ?? 0,
          max:               l.quantite - (l.quantite_livree ?? 0),
          quantite_livree:   l.quantite - (l.quantite_livree ?? 0), // default = full remaining
        }));
      setLignesLiv(lines);
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    } finally {
      setLoadingCmd(false);
    }
  };

  const setQty = (i, v) => {
    setLignesLiv(prev =>
      prev.map((l, j) => j === i ? { ...l, quantite_livree: Math.min(l.max, Math.max(0, Number(v))) } : l)
    );
  };

  // ── submit ────────────────────────────────────────────────────────────────
  const submit = async () => {
    if (!selCmd) return alert("Sélectionnez une commande.");
    const valides = lignesLiv.filter(l => l.quantite_livree > 0);
    if (!valides.length) return alert("Aucune quantité à livrer.");
    setSaving(true);
    try {
      await axiosPrivate.post("/api/livraisons", {
        commande: selCmd._id,
        lignes: valides.map(l => ({
          ligne_commande_id: l.ligne_commande_id,
          article:           l.article,
          quantite_livree:   l.quantite_livree,
        })),
        transporteur,
        numero_suivi: numeroSuivi,
      });
      closeModal();
      fetchAll();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    } finally {
      setSaving(false);
    }
  };

  // ── status transition ─────────────────────────────────────────────────────
  const updateStatut = async (id, statut) => {
    try {
      await axiosPrivate.patch(`/api/livraisons/${id}/statut`, { statut });
      setLivraisons(prev => prev.map(l => l._id === id ? { ...l, statut } : l));
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  // ── helpers ───────────────────────────────────────────────────────────────
  const closeModal = () => {
    setModal(false);
    setSelCmd(null);
    setLignesLiv([]);
    setTransporteur("");
    setNumeroSuivi("");
  };

  const totalModal = lignesLiv.reduce((s, l) => s + l.quantite_livree * l.prix_unitaire, 0);
  const hasQty     = lignesLiv.some(l => l.quantite_livree > 0);

  const filtered = livraisons.filter(l => !filterStatut || l.statut === filterStatut);

  const stats = {
    total:    livraisons.length,
    prepare:  livraisons.filter(l => l.statut === "prepare").length,
    expedie:  livraisons.filter(l => l.statut === "expedie").length,
    livre:    livraisons.filter(l => l.statut === "livre").length,
  };

  // ── render ────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-4">
      <PageHeader
        title="Livraisons clients"
        subtitle="Expédition des commandes — sortie stock et enregistrement comptable automatiques"
        action={<Btn onClick={() => setModal(true)}>+ Nouvelle livraison</Btn>}
      />

      {/* ── Stats ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Total",     value: stats.total,   color: "text-zinc-200"   },
          { label: "Préparées", value: stats.prepare,  color: "text-amber-400"  },
          { label: "Expédiées", value: stats.expedie,  color: "text-blue-400"   },
          { label: "Livrées",   value: stats.livre,    color: "text-emerald-400"},
        ].map(s => (
          <Card key={s.label} className="p-4">
            <p className="text-xs text-zinc-500 uppercase tracking-wider">{s.label}</p>
            <p className={`text-3xl font-bold mt-1 ${s.color}`}>{s.value}</p>
          </Card>
        ))}
      </div>

      {/* ── Filter tabs ── */}
      <div className="flex flex-wrap gap-1">
        {[["", "Toutes"], ["prepare", "Préparées"], ["expedie", "Expédiées"], ["livre", "Livrées"], ["retourne", "Retournées"]].map(([v, lbl]) => (
          <button
            key={v}
            onClick={() => setFilterStatut(v)}
            className={`px-3 py-1.5 text-xs rounded-full border transition-colors ${
              filterStatut === v
                ? "bg-amber-500/20 border-amber-500/50 text-amber-400"
                : "border-zinc-700 text-zinc-500 hover:border-zinc-500 hover:text-zinc-300"
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      {/* ── Table ── */}
      <Card>
        {loading ? <Spinner /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-max">
              <thead>
                <tr className="border-b border-zinc-800">
                  {["", "N° Livraison", "Commande", "Client", "Date", "Lignes", "Transporteur", "Statut", "Actions"].map(h => (
                    <th key={h} className="text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider px-4 py-3 whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(liv => (
                  <>
                    <tr
                      key={liv._id}
                      className="border-b border-zinc-800/50 hover:bg-zinc-800/20 transition-colors cursor-pointer"
                      onClick={() => setExpanded(expanded === liv._id ? null : liv._id)}
                    >
                      {/* Expand toggle */}
                      <td className="px-3 py-3 text-zinc-600 text-xs select-none">
                        {expanded === liv._id ? "▼" : "▶"}
                      </td>
                      <td className="px-4 py-3 font-mono text-amber-400 text-xs font-semibold">
                        {liv.numero}
                      </td>
                      <td className="px-4 py-3 font-mono text-zinc-300 text-xs">
                        {liv.commande?.numero ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-zinc-300">
                        {liv.commande?.client?.nom ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-zinc-400 text-xs whitespace-nowrap">
                        {new Date(liv.date_livraison).toLocaleDateString("fr-FR")}
                      </td>
                      <td className="px-4 py-3 text-zinc-400 text-xs">
                        {liv.lignes?.length ?? 0} article(s)
                      </td>
                      <td className="px-4 py-3 text-zinc-400 text-xs">
                        {liv.transporteur || <span className="text-zinc-600">—</span>}
                        {liv.numero_suivi && (
                          <span className="ml-2 text-zinc-600 font-mono text-xs">#{liv.numero_suivi}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <StatutBadge statut={liv.statut} />
                      </td>
                      <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
                        <div className="flex gap-1">
                          {liv.statut === "prepare" && (
                            <Btn variant="secondary" size="xs" onClick={() => updateStatut(liv._id, "expedie")}>
                              Expédier
                            </Btn>
                          )}
                          {liv.statut === "expedie" && (
                            <Btn variant="secondary" size="xs" onClick={() => updateStatut(liv._id, "livre")}>
                              Confirmer livraison
                            </Btn>
                          )}
                          {liv.statut === "livre" && (
                            <span className="text-xs text-emerald-400 font-medium">✓ Terminé</span>
                          )}
                        </div>
                      </td>
                    </tr>

                    {/* Expanded detail row */}
                    {expanded === liv._id && (
                      <tr key={`${liv._id}-detail`} className="bg-zinc-900/40 border-b border-zinc-800/50">
                        <td colSpan={9} className="px-8 py-3">
                          <LignesDetail lignes={liv.lignes} />
                        </td>
                      </tr>
                    )}
                  </>
                ))}

                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={9} className="px-4 py-10 text-center text-zinc-600">
                      {filterStatut ? "Aucune livraison avec ce statut." : "Aucune livraison enregistrée."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* ── Create Modal ── */}
      <Modal
        open={modal}
        title="Nouvelle livraison"
        onClose={closeModal}
      >
        <div className="space-y-5">

          {/* Commande selector */}
          <div>
            <label className="block text-xs text-zinc-500 font-medium uppercase tracking-wide mb-1.5">
              Commande à livrer *
            </label>
            <Select value={selCmd?._id ?? ""} onChange={e => onCommandeChange(e.target.value)}>
              <option value="">-- Sélectionner une commande --</option>
              {commandes.map(c => (
                <option key={c._id} value={c._id}>
                  {c.numero} — {c.client?.nom} ({STATUT_META[c.statut]?.label ?? c.statut})
                </option>
              ))}
            </Select>
            {commandes.length === 0 && (
              <p className="text-xs text-zinc-600 mt-1">
                Aucune commande confirmée ou en cours disponible.
              </p>
            )}
          </div>

          {/* Loading spinner while fetching commande detail */}
          {loadingCmd && <Spinner />}

          {/* Lines table */}
          {!loadingCmd && selCmd && lignesLiv.length > 0 && (
            <div>
              <p className="text-xs text-zinc-500 font-medium uppercase tracking-wide mb-2">
                Lignes — ajustez les quantités à livrer
              </p>
              <div className="border border-zinc-700/60 rounded-md overflow-hidden">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-zinc-800/70 border-b border-zinc-700">
                      <th className="text-left px-3 py-2 text-zinc-500 font-medium">Article</th>
                      <th className="text-center px-3 py-2 text-zinc-500 font-medium">Commandé</th>
                      <th className="text-center px-3 py-2 text-zinc-500 font-medium">Déjà livré</th>
                      <th className="text-center px-3 py-2 text-zinc-500 font-medium">Prix unit.</th>
                      <th className="text-center px-3 py-2 text-zinc-500 font-medium">À livrer</th>
                      <th className="text-right px-3 py-2 text-zinc-500 font-medium">Montant</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lignesLiv.map((l, i) => (
                      <tr key={l.ligne_commande_id} className={`border-t border-zinc-800/40 ${l.quantite_livree > 0 ? "bg-emerald-400/5" : ""}`}>
                        <td className="px-3 py-2">
                          <div className="font-mono text-amber-400 font-semibold">{l.article_code}</div>
                          <div className="text-zinc-500 mt-0.5">{l.article_libelle}</div>
                        </td>
                        <td className="px-3 py-2 text-center font-mono text-zinc-300">
                          {l.quantite_cmd} {l.article_unite}
                        </td>
                        <td className="px-3 py-2 text-center font-mono text-zinc-500">
                          {l.quantite_deja_livree}
                        </td>
                        <td className="px-3 py-2 text-center font-mono text-zinc-400">
                          {fmt.euro(l.prix_unitaire)}
                        </td>
                        <td className="px-3 py-2 text-center">
                          <input
                            type="number"
                            min={0}
                            max={l.max}
                            value={l.quantite_livree}
                            onChange={e => setQty(i, e.target.value)}
                            className="w-20 bg-zinc-800 border border-zinc-600 text-zinc-100 rounded px-2 py-1 text-xs text-center focus:outline-none focus:border-amber-500 transition-colors"
                          />
                          <span className="text-zinc-600 ml-1 text-xs">/ {l.max}</span>
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-emerald-400 font-semibold">
                          {fmt.euro(l.quantite_livree * l.prix_unitaire)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-zinc-700 bg-zinc-800/40">
                      <td colSpan={5} className="px-3 py-2 text-xs text-zinc-500 text-right font-medium uppercase tracking-wide">
                        Total livraison
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-emerald-400 font-bold text-sm">
                        {fmt.euro(totalModal)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Info box */}
              <div className="mt-2 flex items-start gap-2 text-xs text-zinc-500 bg-zinc-800/40 border border-zinc-700/40 rounded px-3 py-2">
                <span className="text-blue-400 mt-0.5">ℹ</span>
                <span>
                  À la création, le stock PF sera débité automatiquement et une écriture comptable
                  de type <span className="text-emerald-400 font-medium">Vente (7001 / 4111)</span> sera enregistrée.
                </span>
              </div>
            </div>
          )}

          {!loadingCmd && selCmd && lignesLiv.length === 0 && (
            <div className="text-xs text-amber-500 bg-amber-500/10 border border-amber-500/20 rounded px-3 py-2">
              Toutes les lignes de cette commande ont déjà été livrées intégralement.
            </div>
          )}

          {/* Transport info */}
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Transporteur"
              value={transporteur}
              onChange={e => setTransporteur(e.target.value)}
              placeholder="Ex: DHL, FedEx…"
            />
            <Input
              label="N° de suivi"
              value={numeroSuivi}
              onChange={e => setNumeroSuivi(e.target.value)}
              placeholder="Ex: 1Z999AA10123456784"
            />
          </div>
        </div>

        <div className="flex gap-2 mt-5">
          <Btn
            onClick={submit}
            disabled={saving || !selCmd || !hasQty}
          >
            {saving ? "Enregistrement…" : "Créer la livraison"}
          </Btn>
          <Btn variant="secondary" onClick={closeModal}>Annuler</Btn>
        </div>
      </Modal>
    </div>
  );
}
