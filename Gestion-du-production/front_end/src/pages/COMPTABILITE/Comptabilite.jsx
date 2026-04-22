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

// Standard chart of accounts (plan comptable simplifié)
const COMPTES = [
  { code: "310000", label: "310000 — Stocks matières premières" },
  { code: "355000", label: "355000 — Stocks produits finis" },
  { code: "601000", label: "601000 — Achats matières premières" },
  { code: "701000", label: "701000 — Ventes produits finis" },
  { code: "401000", label: "401000 — Fournisseurs" },
  { code: "411000", label: "411000 — Clients" },
  { code: "603000", label: "603000 — Variation stocks MP" },
  { code: "713000", label: "713000 — Variation stocks PF" },
  { code: "621000", label: "621000 — Personnel fabrication" },
  { code: "681000", label: "681000 — Dotations amortissements" },
];

const EMPTY_FORM = {
  type: "ajustement",
  libelle: "",
  montant_debit: 0,
  montant_credit: 0,
  compte_debit: "",
  compte_credit: "",
  date_ecriture: new Date().toISOString().slice(0, 10),
};

export default function Comptabilite() {
  const axiosPrivate = useAxiosPrivate();
  const { keycloak, initialized } = useKeycloak();

  const [data, setData] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [filterType, setFilterType] = useState("");
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const fetchData = async () => {
    setLoading(true);
    try {
      const typeQ = filterType ? `&type=${filterType}` : "";
      const res = await axiosPrivate.get(`/api/comptabilite?page=${page}&limit=50${typeQ}`);
      // Backend returns paginated: { data: [], total: N } or flat array
      if (Array.isArray(res.data)) {
        setData(res.data);
        setTotal(res.data.length);
      } else {
        setData(res.data.data ?? res.data.ecritures ?? []);
        setTotal(res.data.total ?? 0);
      }
    } catch (err) {
      console.error(err);
      alert("Erreur lors du chargement des écritures comptables");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!initialized || !keycloak.authenticated) return;
    fetchData();
  }, [initialized, keycloak.authenticated, page, filterType]);

  const valider = async (id) => {
    try {
      await axiosPrivate.patch(`/api/comptabilite/${id}/valider`);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  const submit = async () => {
    if (!form.libelle || !form.compte_debit || !form.compte_credit) {
      return alert("Veuillez remplir le libellé et les comptes débit/crédit.");
    }
    if (form.montant_debit <= 0 && form.montant_credit <= 0) {
      return alert("Veuillez saisir un montant (débit ou crédit).");
    }
    try {
      await axiosPrivate.post("/api/comptabilite", {
        ...form,
        montant_debit: Number(form.montant_debit),
        montant_credit: Number(form.montant_credit),
        source: "manuel",
      });
      setModal(false);
      setForm(EMPTY_FORM);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  const exportCSV = async () => {
    try {
      const res = await axiosPrivate.get("/api/comptabilite/export/csv", { responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = `ecritures-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert("Erreur export CSV");
    }
  };

  // Running totals from visible rows
  const totalDebit = data.reduce((s, r) => s + (r.montant_debit ?? 0), 0);
  const totalCredit = data.reduce((s, r) => s + (r.montant_credit ?? 0), 0);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Comptabilité Générale"
        subtitle="Journal des écritures comptables"
        action={
          <div className="flex gap-2">
            <Btn variant="secondary" onClick={exportCSV}>Export CSV</Btn>
            <Btn onClick={() => { setForm(EMPTY_FORM); setModal(true); }}>+ Écriture manuelle</Btn>
          </div>
        }
      />

      {/* Summary */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Total Débit (page)", value: fmt.euro(totalDebit), color: "text-red-400" },
          { label: "Total Crédit (page)", value: fmt.euro(totalCredit), color: "text-emerald-400" },
          { label: "Solde", value: fmt.euro(Math.abs(totalDebit - totalCredit)), color: Math.abs(totalDebit - totalCredit) < 0.01 ? "text-emerald-400" : "text-amber-400" },
        ].map(s => (
          <Card key={s.label} className="p-4">
            <p className="text-xs text-zinc-500">{s.label}</p>
            <p className={`text-lg font-semibold font-mono mt-1 ${s.color}`}>{s.value}</p>
          </Card>
        ))}
      </div>

      {/* Filter */}
      <div className="flex gap-3">
        <Select value={filterType} onChange={e => { setFilterType(e.target.value); setPage(1); }}>
          <option value="">Tous les types</option>
          <option value="entree_stock">Entrée stock</option>
          <option value="sortie_stock">Sortie stock</option>
          <option value="vente">Vente</option>
          <option value="achat">Achat</option>
          <option value="ajustement">Ajustement</option>
        </Select>
      </div>

      <Card>
        {loading ? (
          <Spinner />
        ) : (
          <>
            <Table
              columns={[
                { key: "numero", label: "Numéro", render: r => <span className="font-mono text-amber-400 text-xs">{r.numero}</span> },
                { key: "date_ecriture", label: "Date", render: r => fmt.date(r.date_ecriture) },
                { key: "type", label: "Type", render: r => <Badge label={r.type} /> },
                { key: "libelle", label: "Libellé", render: r => <span className="text-xs">{r.libelle}</span> },
                { key: "compte_debit", label: "Cpte D.", render: r => <span className="font-mono text-xs text-zinc-400">{r.compte_debit}</span> },
                { key: "montant_debit", label: "Débit", render: r => r.montant_debit ? <span className="font-mono text-red-400">{fmt.euro(r.montant_debit)}</span> : <span className="text-zinc-600">—</span> },
                { key: "compte_credit", label: "Cpte C.", render: r => <span className="font-mono text-xs text-zinc-400">{r.compte_credit}</span> },
                { key: "montant_credit", label: "Crédit", render: r => r.montant_credit ? <span className="font-mono text-emerald-400">{fmt.euro(r.montant_credit)}</span> : <span className="text-zinc-600">—</span> },
                { key: "source", label: "Source", render: r => <span className="text-xs text-zinc-500">{r.source ?? "—"}</span> },
                { key: "valide", label: "Validé", render: r => r.valide ? <Badge label="valide" /> : <span className="text-zinc-600 text-xs">—</span> },
              ]}
              rows={data}
              onAction={r => !r.valide ? (
                <Btn variant="success" size="xs" onClick={() => valider(r._id)}>Valider</Btn>
              ) : null}
            />

            {/* Pagination */}
            <div className="flex items-center justify-between p-4 border-t border-zinc-800">
              <span className="text-xs text-zinc-500">{data.length} entrées affichées{total > 0 ? ` / ${total} total` : ""}</span>
              <div className="flex gap-2">
                <Btn variant="secondary" size="xs" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Précédent</Btn>
                <span className="text-zinc-500 text-sm px-2 py-1">Page {page}</span>
                <Btn variant="secondary" size="xs" disabled={data.length < 50} onClick={() => setPage(p => p + 1)}>Suivant</Btn>
              </div>
            </div>
          </>
        )}
      </Card>

      {/* ── Create Modal */}
      <Modal open={modal} title="Nouvelle Écriture Manuelle" onClose={() => setModal(false)}>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Select label="Type *" value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
              <option value="ajustement">Ajustement</option>
              <option value="entree_stock">Entrée stock</option>
              <option value="sortie_stock">Sortie stock</option>
              <option value="vente">Vente</option>
              <option value="achat">Achat</option>
            </Select>
            <Input
              label="Date écriture"
              type="date"
              value={form.date_ecriture}
              onChange={e => setForm(f => ({ ...f, date_ecriture: e.target.value }))}
            />
          </div>

          <Input
            label="Libellé *"
            value={form.libelle}
            onChange={e => setForm(f => ({ ...f, libelle: e.target.value }))}
            placeholder="Description de l'écriture…"
          />

          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Compte Débit *"
              value={form.compte_debit}
              onChange={e => setForm(f => ({ ...f, compte_debit: e.target.value }))}
            >
              <option value="">-- Compte débit --</option>
              {COMPTES.map(c => <option key={c.code} value={c.code}>{c.label}</option>)}
            </Select>
            <Input
              label="Montant Débit (€)"
              type="number"
              min="0"
              step="0.01"
              value={form.montant_debit}
              onChange={e => setForm(f => ({ ...f, montant_debit: e.target.value, montant_credit: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Compte Crédit *"
              value={form.compte_credit}
              onChange={e => setForm(f => ({ ...f, compte_credit: e.target.value }))}
            >
              <option value="">-- Compte crédit --</option>
              {COMPTES.map(c => <option key={c.code} value={c.code}>{c.label}</option>)}
            </Select>
            <Input
              label="Montant Crédit (€)"
              type="number"
              min="0"
              step="0.01"
              value={form.montant_credit}
              onChange={e => setForm(f => ({ ...f, montant_credit: e.target.value }))}
            />
          </div>

          <p className="text-xs text-zinc-500">La partie double doit être équilibrée (débit = crédit).</p>
        </div>
        <div className="flex gap-2 mt-4">
          <Btn onClick={submit}>Créer écriture</Btn>
          <Btn variant="secondary" onClick={() => setModal(false)}>Annuler</Btn>
        </div>
      </Modal>
    </div>
  );
}
