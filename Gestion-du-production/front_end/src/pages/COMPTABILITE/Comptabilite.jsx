import { useEffect, useState, useCallback } from "react";
import useAxiosPrivate from "../../api/useAxiosPrivate";
import { PageHeader, Modal } from "../../components/ui/Layout";
import { Card } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";
import { Btn, Input, Select } from "../../components/ui/Form";
import { fmt } from "../../components/ui/Fmt";
import { useKeycloak } from "@react-keycloak/web";

// ── Plan comptable (4-digit codes matching backend) ──────────────────────────
const COMPTES = [
  { code: "3101", label: "3101 — Stocks matières premières" },
  { code: "3551", label: "3551 — Stocks produits finis" },
  { code: "4011", label: "4011 — Fournisseurs" },
  { code: "4111", label: "4111 — Clients" },
  { code: "6011", label: "6011 — Achats matières premières" },
  { code: "6031", label: "6031 — Variation stocks MP" },
  { code: "6411", label: "6411 — Personnel fabrication" },
  { code: "6811", label: "6811 — Dotations amortissements" },
  { code: "7001", label: "7001 — Ventes produits finis" },
  { code: "7131", label: "7131 — Variation stocks PF" },
];

const TYPE_LABELS = {
  entree_stock: "Entrée stock",
  sortie_stock: "Sortie stock",
  vente:        "Vente",
  achat:        "Achat",
  ajustement:   "Ajustement",
};

const TYPE_COLORS = {
  entree_stock: "text-sky-400 bg-sky-400/10 border-sky-400/20",
  sortie_stock: "text-orange-400 bg-orange-400/10 border-orange-400/20",
  vente:        "text-emerald-400 bg-emerald-400/10 border-emerald-400/20",
  achat:        "text-blue-400 bg-blue-400/10 border-blue-400/20",
  ajustement:   "text-zinc-400 bg-zinc-700/40 border-zinc-600",
};

const SOURCE_LABELS = {
  reception: "Réception",
  livraison: "Livraison",
  OF:        "OF",
  inventaire:"Inventaire",
  manuel:    "Manuel",
};

function TypeBadge({ type }) {
  const cls = TYPE_COLORS[type] ?? TYPE_COLORS.ajustement;
  return (
    <span className={`inline-block text-xs font-medium px-2 py-0.5 rounded-full border ${cls}`}>
      {TYPE_LABELS[type] ?? type}
    </span>
  );
}

const EMPTY_FORM = {
  type: "ajustement",
  libelle: "",
  montant: "",
  compte_debit: "",
  compte_credit: "",
  date_ecriture: new Date().toISOString().slice(0, 10),
};

// ── Main page ─────────────────────────────────────────────────────────────────
export default function Comptabilite() {
  const axiosPrivate = useAxiosPrivate();
  const { keycloak, initialized } = useKeycloak();

  // List state
  const [data, setData]         = useState([]);
  const [total, setTotal]       = useState(0);
  const [pages, setPages]       = useState(1);
  const [loading, setLoading]   = useState(true);
  const [page, setPage]         = useState(1);

  // Stats state
  const [stats, setStats]       = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);

  // Filters
  const [filterType, setFilterType]     = useState("");
  const [filterValide, setFilterValide] = useState("");
  const [filterDebut, setFilterDebut]   = useState("");
  const [filterFin, setFilterFin]       = useState("");

  // Modal
  const [modal, setModal]   = useState(false);
  const [form, setForm]     = useState({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);

  // ── build query string ─────────────────────────────────────────────────────
  const buildQuery = useCallback((extra = {}) => {
    const p = new URLSearchParams();
    if (filterType)   p.set("type",   filterType);
    if (filterValide) p.set("valide", filterValide);
    if (filterDebut)  p.set("debut",  filterDebut);
    if (filterFin)    p.set("fin",    filterFin);
    Object.entries(extra).forEach(([k, v]) => p.set(k, v));
    return p.toString();
  }, [filterType, filterValide, filterDebut, filterFin]);

  // ── fetch list ─────────────────────────────────────────────────────────────
  const fetchData = useCallback(async (pg = page) => {
    setLoading(true);
    try {
      const q = buildQuery({ page: pg, limit: 50 });
      const res = await axiosPrivate.get(`/api/comptabilite?${q}`);
      setData(res.data.data ?? []);
      setTotal(res.data.total ?? 0);
      setPages(res.data.pages ?? 1);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [buildQuery, page]);

  // ── fetch stats ────────────────────────────────────────────────────────────
  const fetchStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const q = buildQuery();
      const res = await axiosPrivate.get(`/api/comptabilite/stats?${q}`);
      setStats(res.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setStatsLoading(false);
    }
  }, [buildQuery]);

  useEffect(() => {
    if (!initialized || !keycloak.authenticated) return;
    fetchData(page);
    fetchStats();
  }, [initialized, keycloak.authenticated, page, filterType, filterValide, filterDebut, filterFin]);

  const applyFilters = () => { setPage(1); fetchData(1); fetchStats(); };

  const resetFilters = () => {
    setFilterType(""); setFilterValide(""); setFilterDebut(""); setFilterFin("");
    setPage(1);
  };

  // ── validate ───────────────────────────────────────────────────────────────
  const valider = async (id) => {
    try {
      await axiosPrivate.patch(`/api/comptabilite/${id}/valider`);
      fetchData(page);
      fetchStats();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  // ── create manual entry ────────────────────────────────────────────────────
  const submit = async () => {
    if (!form.libelle)       return alert("Libellé requis.");
    if (!form.compte_debit)  return alert("Compte débit requis.");
    if (!form.compte_credit) return alert("Compte crédit requis.");
    const montant = Number(form.montant);
    if (!montant || montant <= 0) return alert("Montant requis (> 0).");

    setSaving(true);
    try {
      await axiosPrivate.post("/api/comptabilite", {
        type: form.type,
        libelle: form.libelle,
        montant_debit:  montant,
        montant_credit: montant,
        compte_debit:  form.compte_debit,
        compte_credit: form.compte_credit,
        date_ecriture: form.date_ecriture,
        source: "manuel",
      });
      setModal(false);
      setForm({ ...EMPTY_FORM });
      fetchData(page);
      fetchStats();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    } finally {
      setSaving(false);
    }
  };

  // ── export CSV ─────────────────────────────────────────────────────────────
  const exportCSV = async () => {
    try {
      const q = buildQuery();
      const res = await axiosPrivate.get(`/api/comptabilite/export/csv?${q}`, {
        responseType: "blob",
      });
      const url = URL.createObjectURL(new Blob([res.data], { type: "text/csv;charset=utf-8;" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `ecritures-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      alert("Erreur export CSV");
    }
  };

  // ── balance sign helper ────────────────────────────────────────────────────
  const balance = stats ? stats.totalCredit - stats.totalDebit : 0;
  const balanceColor = Math.abs(balance) < 0.01 ? "text-emerald-400"
    : balance > 0 ? "text-emerald-400" : "text-red-400";

  // ── render ─────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-4">
      <PageHeader
        title="Comptabilité Générale"
        subtitle="Journal des écritures — partie double, plan comptable 4 chiffres"
        action={
          <div className="flex gap-2">
            <Btn variant="secondary" onClick={exportCSV}>↓ Export CSV</Btn>
            <Btn onClick={() => { setForm({ ...EMPTY_FORM }); setModal(true); }}>
              + Écriture manuelle
            </Btn>
          </div>
        }
      />

      {/* ── Global stats cards ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {statsLoading ? (
          <div className="col-span-4"><Spinner /></div>
        ) : (
          <>
            <Card className="p-4">
              <p className="text-xs text-zinc-500 uppercase tracking-wide">Écritures</p>
              <p className="text-2xl font-bold text-zinc-200 mt-1 font-mono">
                {stats?.count ?? 0}
                <span className="text-sm text-zinc-500 ml-2 font-normal">
                  ({stats?.valides ?? 0} validées)
                </span>
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-zinc-500 uppercase tracking-wide">Total Débit</p>
              <p className="text-2xl font-bold text-zinc-300 mt-1 font-mono">
                {fmt.euro(stats?.totalDebit ?? 0)}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-zinc-500 uppercase tracking-wide">Total Crédit</p>
              <p className="text-2xl font-bold text-zinc-300 mt-1 font-mono">
                {fmt.euro(stats?.totalCredit ?? 0)}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-zinc-500 uppercase tracking-wide">Balance (C − D)</p>
              <p className={`text-2xl font-bold mt-1 font-mono ${balanceColor}`}>
                {balance >= 0 ? "+" : ""}{fmt.euro(balance)}
              </p>
            </Card>
          </>
        )}
      </div>

      {/* ── By-type breakdown ── */}
      {stats?.byType?.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {stats.byType.map(t => (
            <button
              key={t._id}
              onClick={() => { setFilterType(t._id === filterType ? "" : t._id); setPage(1); }}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs transition-colors ${
                filterType === t._id
                  ? "bg-amber-500/20 border-amber-500/50 text-amber-400"
                  : "border-zinc-700 text-zinc-400 hover:border-zinc-500 hover:text-zinc-200"
              }`}
            >
              <span className={`w-2 h-2 rounded-full`}
                    style={{ background: TYPE_COLORS[t._id]?.match(/text-(\w+-\d+)/)?.[0] }} />
              <span className="font-medium">{TYPE_LABELS[t._id] ?? t._id}</span>
              <span className="text-zinc-600">({t.count})</span>
              <span className="font-mono">{fmt.euro(t.credit)}</span>
            </button>
          ))}
        </div>
      )}

      {/* ── Filters ── */}
      <Card className="p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-xs text-zinc-500 mb-1 uppercase tracking-wide">Type</label>
            <Select value={filterType} onChange={e => setFilterType(e.target.value)}>
              <option value="">Tous</option>
              {Object.entries(TYPE_LABELS).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </Select>
          </div>
          <div>
            <label className="block text-xs text-zinc-500 mb-1 uppercase tracking-wide">Statut</label>
            <Select value={filterValide} onChange={e => setFilterValide(e.target.value)}>
              <option value="">Toutes</option>
              <option value="false">Non validées</option>
              <option value="true">Validées</option>
            </Select>
          </div>
          <div>
            <label className="block text-xs text-zinc-500 mb-1 uppercase tracking-wide">Du</label>
            <Input type="date" value={filterDebut} onChange={e => setFilterDebut(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs text-zinc-500 mb-1 uppercase tracking-wide">Au</label>
            <Input type="date" value={filterFin} onChange={e => setFilterFin(e.target.value)} />
          </div>
          <Btn onClick={applyFilters}>Appliquer</Btn>
          {(filterType || filterValide || filterDebut || filterFin) && (
            <Btn variant="secondary" onClick={resetFilters}>Réinitialiser</Btn>
          )}
        </div>
      </Card>

      {/* ── Journal table ── */}
      <Card>
        {loading ? <Spinner /> : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-xs min-w-max">
                <thead>
                  <tr className="border-b border-zinc-800">
                    {[
                      "N° Écriture", "Date", "Type", "Libellé", "Réf. source",
                      "Article", "Cpte Débit", "Débit", "Cpte Crédit", "Crédit", "Statut", ""
                    ].map(h => (
                      <th key={h} className="text-left text-zinc-500 font-semibold uppercase tracking-wider px-3 py-3 whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.map(r => (
                    <tr key={r._id} className="border-b border-zinc-800/40 hover:bg-zinc-800/20 transition-colors">
                      <td className="px-3 py-2 font-mono text-amber-400 whitespace-nowrap">{r.numero}</td>
                      <td className="px-3 py-2 text-zinc-400 whitespace-nowrap">
                        {new Date(r.date_ecriture).toLocaleDateString("fr-FR")}
                      </td>
                      <td className="px-3 py-2"><TypeBadge type={r.type} /></td>
                      <td className="px-3 py-2 text-zinc-300 max-w-[220px] truncate" title={r.libelle}>
                        {r.libelle}
                      </td>
                      <td className="px-3 py-2 font-mono text-zinc-500 whitespace-nowrap">
                        {r.source_ref
                          ? <span>{SOURCE_LABELS[r.source] ?? r.source} — <span className="text-zinc-400">{r.source_ref}</span></span>
                          : <span className="text-zinc-700">{SOURCE_LABELS[r.source] ?? r.source ?? "—"}</span>
                        }
                      </td>
                      <td className="px-3 py-2 font-mono text-zinc-400">
                        {r.article?.code ?? <span className="text-zinc-700">—</span>}
                      </td>
                      <td className="px-3 py-2 font-mono text-zinc-500 whitespace-nowrap">{r.compte_debit}</td>
                      <td className="px-3 py-2 font-mono text-zinc-200 whitespace-nowrap text-right">
                        {r.montant_debit ? fmt.euro(r.montant_debit) : <span className="text-zinc-700">—</span>}
                      </td>
                      <td className="px-3 py-2 font-mono text-zinc-500 whitespace-nowrap">{r.compte_credit}</td>
                      <td className="px-3 py-2 font-mono text-zinc-200 whitespace-nowrap text-right">
                        {r.montant_credit ? fmt.euro(r.montant_credit) : <span className="text-zinc-700">—</span>}
                      </td>
                      <td className="px-3 py-2">
                        {r.valide
                          ? <span className="text-xs text-emerald-400 font-medium">✓ Validé</span>
                          : <span className="text-xs text-amber-500">En attente</span>
                        }
                      </td>
                      <td className="px-3 py-2">
                        {!r.valide && (
                          <Btn variant="secondary" size="xs" onClick={() => valider(r._id)}>
                            Valider
                          </Btn>
                        )}
                      </td>
                    </tr>
                  ))}
                  {data.length === 0 && (
                    <tr>
                      <td colSpan={12} className="px-4 py-10 text-center text-zinc-600">
                        Aucune écriture trouvée.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between px-4 py-3 border-t border-zinc-800">
              <span className="text-xs text-zinc-500">
                {total} écriture(s) — page {page} / {pages}
              </span>
              <div className="flex gap-2">
                <Btn variant="secondary" size="xs" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
                  ← Préc.
                </Btn>
                <Btn variant="secondary" size="xs" disabled={page >= pages} onClick={() => setPage(p => p + 1)}>
                  Suiv. →
                </Btn>
              </div>
            </div>
          </>
        )}
      </Card>

      {/* ── Create Modal ── */}
      <Modal open={modal} title="Nouvelle écriture manuelle" onClose={() => setModal(false)}>
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Type *"
              value={form.type}
              onChange={e => setForm(f => ({ ...f, type: e.target.value }))}
            >
              {Object.entries(TYPE_LABELS).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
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

          <Input
            label="Montant (€) *"
            type="number"
            min="0"
            step="0.01"
            value={form.montant}
            onChange={e => setForm(f => ({ ...f, montant: e.target.value }))}
            placeholder="Ex: 1500.00"
          />

          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Compte Débit *"
              value={form.compte_debit}
              onChange={e => setForm(f => ({ ...f, compte_debit: e.target.value }))}
            >
              <option value="">— Sélectionner —</option>
              {COMPTES.map(c => <option key={c.code} value={c.code}>{c.label}</option>)}
            </Select>
            <Select
              label="Compte Crédit *"
              value={form.compte_credit}
              onChange={e => setForm(f => ({ ...f, compte_credit: e.target.value }))}
            >
              <option value="">— Sélectionner —</option>
              {COMPTES.map(c => <option key={c.code} value={c.code}>{c.label}</option>)}
            </Select>
          </div>

          <div className="bg-zinc-800/50 border border-zinc-700/40 rounded-md px-3 py-2 text-xs text-zinc-400">
            <span className="text-blue-400">ℹ</span>&nbsp;
            En comptabilité en partie double, débit = crédit.
            Le même montant est enregistré sur les deux comptes.
          </div>
        </div>

        <div className="flex gap-2 mt-4">
          <Btn onClick={submit} disabled={saving}>
            {saving ? "Enregistrement…" : "Créer écriture"}
          </Btn>
          <Btn variant="secondary" onClick={() => setModal(false)}>Annuler</Btn>
        </div>
      </Modal>
    </div>
  );
}
