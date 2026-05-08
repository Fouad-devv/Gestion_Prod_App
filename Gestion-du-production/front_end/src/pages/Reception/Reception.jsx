import { useEffect, useState } from "react";
import useAxiosPrivate from "../../api/useAxiosPrivate";
import { PageHeader, Modal } from "../../components/ui/Layout";
import { Card } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";
import { Table } from "../../components/ui/Table";
import { Badge } from "../../components/ui/Badge";
import { Btn, Input, Select } from "../../components/ui/Form";
import { fmt } from "../../components/ui/Fmt";
import { useKeycloak } from "@react-keycloak/web";

const EMPTY_FORM = {
  ordre_achat: "",
  article: "",
  quantite_attendue: 0,
  quantite_recue: 0,
  quantite_acceptee: 0,
  quantite_refusee: 0,
  lot: "",
  date_reception: new Date().toISOString().slice(0, 10),
  controle_qualite: { statut: "en_attente", observations: "" },
};

export default function Receptions() {
  const axiosPrivate = useAxiosPrivate();
  const { keycloak, initialized } = useKeycloak();

  const [receptions, setReceptions] = useState([]);
  const [oas, setOas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const fetchReceptions = async () => {
    setLoading(true);
    try {
      const res = await axiosPrivate.get("/api/receptions");
      setReceptions(Array.isArray(res.data) ? res.data : res.data.data ?? []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchOAs = async () => {
    try {
      // Only OAs that are confirmed or in_progress (ready to receive)
      const res = await axiosPrivate.get("/api/oa?statut=confirme");
      const confirmed = Array.isArray(res.data) ? res.data : res.data.data ?? [];
      const res2 = await axiosPrivate.get("/api/oa?statut=en_cours");
      const inProgress = Array.isArray(res2.data) ? res2.data : res2.data.data ?? [];
      setOas([...confirmed, ...inProgress]);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (!initialized || !keycloak.authenticated) return;
    fetchReceptions();
    fetchOAs();
  }, [initialized, keycloak.authenticated]);

  // When an OA is selected, pre-fill article and expected quantity
  const onSelectOA = (oaId) => {
    const oa = oas.find(o => o._id === oaId);
    if (oa) {
      const remaining = (oa.quantite_commandee ?? 0) - (oa.quantite_recue ?? 0);
      setForm(f => ({
        ...f,
        ordre_achat: oaId,
        article: oa.article?._id ?? oa.article,
        quantite_attendue: remaining > 0 ? remaining : oa.quantite_commandee,
        quantite_recue: remaining > 0 ? remaining : oa.quantite_commandee,
        quantite_acceptee: remaining > 0 ? remaining : oa.quantite_commandee,
        quantite_refusee: 0,
      }));
    } else {
      setForm(f => ({ ...f, ordre_achat: oaId }));
    }
  };

  // Sync accepted+refused when received qty changes
  const onQteRecue = (val) => {
    const qte = Number(val);
    setForm(f => ({ ...f, quantite_recue: qte, quantite_acceptee: qte, quantite_refusee: 0 }));
  };

  const onQteAcceptee = (val) => {
    const acc = Number(val);
    const ref = Math.max(0, form.quantite_recue - acc);
    setForm(f => ({ ...f, quantite_acceptee: acc, quantite_refusee: ref }));
  };

  const openModal = () => {
    setForm(EMPTY_FORM);
    setModal(true);
  };

  const submit = async () => {
    if (!form.ordre_achat || !form.quantite_recue) {
      return alert("Veuillez sélectionner un OA et saisir la quantité reçue.");
    }
    try {
      await axiosPrivate.post("/api/receptions", form);
      setModal(false);
      fetchReceptions();
      fetchOAs(); // refresh OA statuses
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  const selectedOA = oas.find(o => o._id === form.ordre_achat);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Réceptions Fournisseurs"
        subtitle="Réception des marchandises liées aux Ordres d'Achat"
        action={<Btn onClick={openModal}>+ Nouvelle réception</Btn>}
      />

      <Card>
        {loading ? (
          <Spinner />
        ) : (
          <Table
            columns={[
              { key: "numero", label: "N° Réception", render: r => <span className="font-mono text-amber-400 text-xs">{r.numero}</span> },
              { key: "ordre_achat", label: "OA", render: r => <span className="font-mono text-xs">{r.ordre_achat?.numero}</span> },
              { key: "article", label: "Article", render: r => <div><div className="font-mono text-xs text-zinc-400">{r.article?.code}</div><div className="text-sm">{r.article?.libelle}</div></div> },
              { key: "quantite_attendue", label: "Attendue", render: r => <span className="font-mono">{fmt.num(r.quantite_attendue)}</span> },
              { key: "quantite_recue", label: "Reçue", render: r => <span className="font-mono text-emerald-400">{fmt.num(r.quantite_recue)}</span> },
              { key: "quantite_acceptee", label: "Acceptée", render: r => <span className="font-mono text-sky-400">{fmt.num(r.quantite_acceptee)}</span> },
              { key: "quantite_refusee", label: "Refusée", render: r => r.quantite_refusee > 0 ? <span className="font-mono text-red-400">{fmt.num(r.quantite_refusee)}</span> : <span className="text-zinc-600">—</span> },
              { key: "lot", label: "Lot", render: r => r.lot ? <span className="font-mono text-xs text-zinc-400">{r.lot}</span> : <span className="text-zinc-600">—</span> },
              { key: "date_reception", label: "Date réception", render: r => fmt.date(r.date_reception) },
              { key: "controle_qualite", label: "Contrôle QC", render: r => <Badge label={r.controle_qualite?.statut ?? "en_attente"} /> },
            ]}
            rows={receptions}
          />
        )}
      </Card>

      {/* ── Create Modal */}
      <Modal open={modal} title="Nouvelle Réception" onClose={() => setModal(false)}>
        <div className="space-y-3">
          {/* OA selection */}
          <Select
            label="Ordre d'Achat *"
            value={form.ordre_achat}
            onChange={e => onSelectOA(e.target.value)}
          >
            <option value="">-- Sélectionner un OA confirmé --</option>
            {oas.map(oa => (
              <option key={oa._id} value={oa._id}>
                {oa.numero} — {oa.article?.libelle} ({oa.fournisseur?.nom}) — Commandé: {oa.quantite_commandee} / Reçu: {oa.quantite_recue ?? 0}
              </option>
            ))}
          </Select>

          {selectedOA && (
            <div className="bg-zinc-800/60 rounded-lg p-3 text-xs space-y-1 border border-zinc-700">
              <div className="text-zinc-400">Fournisseur : <span className="text-zinc-200">{selectedOA.fournisseur?.nom}</span></div>
              <div className="text-zinc-400">Article : <span className="text-zinc-200">{selectedOA.article?.code} — {selectedOA.article?.libelle}</span></div>
              <div className="text-zinc-400">Qté commandée : <span className="font-mono text-zinc-200">{selectedOA.quantite_commandee}</span> | Déjà reçu : <span className="font-mono text-emerald-400">{selectedOA.quantite_recue ?? 0}</span></div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Qté reçue *"
              type="number"
              min="0"
              value={form.quantite_recue}
              onChange={e => onQteRecue(e.target.value)}
            />
            <Input
              label="Qté acceptée"
              type="number"
              min="0"
              max={form.quantite_recue}
              value={form.quantite_acceptee}
              onChange={e => onQteAcceptee(e.target.value)}
            />
            <Input
              label="Qté refusée"
              type="number"
              min="0"
              value={form.quantite_refusee}
              readOnly
              className="opacity-60"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Date réception"
              type="date"
              value={form.date_reception}
              onChange={e => setForm(f => ({ ...f, date_reception: e.target.value }))}
            />
            <Input
              label="N° Lot"
              value={form.lot}
              onChange={e => setForm(f => ({ ...f, lot: e.target.value }))}
              placeholder="Ex: LOT-2025-001"
            />
          </div>

          {/* Quality control */}
          <div>
            <p className="text-xs font-medium text-zinc-400 mb-2">Contrôle Qualité</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select
                label="Statut QC"
                value={form.controle_qualite.statut}
                onChange={e => setForm(f => ({ ...f, controle_qualite: { ...f.controle_qualite, statut: e.target.value } }))}
              >
                <option value="en_attente">En attente</option>
                <option value="accepte">Accepté</option>
                <option value="refuse">Refusé</option>
                <option value="controle_partiel">Contrôle partiel</option>
              </Select>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-zinc-400">Observations QC</label>
                <input
                  className="bg-zinc-800 border border-zinc-700 text-zinc-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-500"
                  value={form.controle_qualite.observations}
                  onChange={e => setForm(f => ({ ...f, controle_qualite: { ...f.controle_qualite, observations: e.target.value } }))}
                  placeholder="Observations…"
                />
              </div>
            </div>
          </div>

          <p className="text-xs text-zinc-500">La réception va mettre à jour le stock et l'état de l'OA automatiquement.</p>
        </div>
        <div className="flex gap-2 mt-4">
          <Btn onClick={submit}>Enregistrer réception</Btn>
          <Btn variant="secondary" onClick={() => setModal(false)}>Annuler</Btn>
        </div>
      </Modal>
    </div>
  );
}
