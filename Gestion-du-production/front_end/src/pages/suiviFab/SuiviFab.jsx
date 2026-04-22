import { useCallback, useEffect, useState } from "react";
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
  of: "",
  quantite_realisee: 0,
  quantite_rebut: 0,
  observations: "",
};

export default function SuiviFabrication() {
  const axiosPrivate = useAxiosPrivate();
  const { keycloak, initialized } = useKeycloak();

  const [data, setData] = useState([]);
  const [ofs, setOfs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [filterOf, setFilterOf] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);

  const selectedOF = ofs.find(o => o._id === form.of);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const q = filterOf ? `?of=${filterOf}` : "";
      const res = await axiosPrivate.get(`/api/suivi${q}`);
      setData(Array.isArray(res.data) ? res.data : res.data.data ?? []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [axiosPrivate, filterOf]);

  const fetchOFs = useCallback(async () => {
    try {
      const [res1, res2] = await Promise.all([
        axiosPrivate.get("/api/of?statut=lance"),
        axiosPrivate.get("/api/of?statut=en_cours"),
      ]);
      const launched    = Array.isArray(res1.data) ? res1.data : res1.data.data ?? [];
      const inProgress  = Array.isArray(res2.data) ? res2.data : res2.data.data ?? [];
      setOfs([...launched, ...inProgress]);
    } catch (err) {
      console.error(err);
    }
  }, [axiosPrivate]);

  useEffect(() => {
    if (!initialized || !keycloak.authenticated) return;
    fetchOFs();
  }, [initialized, keycloak.authenticated, fetchOFs]);

  useEffect(() => {
    if (!initialized || !keycloak.authenticated) return;
    fetchData();
  }, [initialized, keycloak.authenticated, fetchData]);

  const openModal = () => {
    setForm(EMPTY_FORM);
    setModal(true);
  };

  const submit = async () => {
    if (!form.of || Number(form.quantite_realisee) <= 0) {
      return alert("Veuillez sélectionner un OF et saisir la quantité réalisée.");
    }
    try {
      await axiosPrivate.post("/api/suivi", {
        of: form.of,
        quantite_realisee: Number(form.quantite_realisee),
        quantite_rebut: Number(form.quantite_rebut),
        observations: form.observations,
      });
      setModal(false);
      fetchData();
      fetchOFs();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  const totalRealise = data.reduce((s, r) => s + (r.quantite_realisee ?? 0), 0);
  const totalRebut   = data.reduce((s, r) => s + (r.quantite_rebut ?? 0), 0);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Suivi de Fabrication"
        subtitle="Saisie de production par Ordre de Fabrication"
        action={<Btn onClick={openModal}>+ Saisir production</Btn>}
      />

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="p-4">
          <p className="text-xs text-zinc-500">Total produit</p>
          <p className="text-xl font-semibold font-mono mt-1 text-emerald-400">{fmt.num(totalRealise)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-zinc-500">Total rebut</p>
          <p className="text-xl font-semibold font-mono mt-1 text-red-400">{fmt.num(totalRebut)}</p>
        </Card>
      </div>

      {/* Filter */}
      <div className="flex gap-3">
        <Select value={filterOf} onChange={e => setFilterOf(e.target.value)}>
          <option value="">Tous les OFs</option>
          {ofs.map(of => (
            <option key={of._id} value={of._id}>{of.numero} — {of.article?.libelle}</option>
          ))}
        </Select>
        {filterOf && <Btn variant="ghost" size="xs" onClick={() => setFilterOf("")}>Effacer filtre</Btn>}
      </div>

      <Card>
        {loading ? <Spinner /> : (
          <Table
            columns={[
              { key: "of",               label: "N° OF",       render: r => <span className="font-mono text-amber-400 text-xs">{r.of?.numero}</span> },
              { key: "article",          label: "Produit",     render: r => r.of?.article?.libelle ?? "—" },
              { key: "quantite_realisee",label: "Qté produite",render: r => <span className="text-emerald-400 font-mono font-semibold">{fmt.num(r.quantite_realisee)}</span> },
              { key: "quantite_rebut",   label: "Rebut",       render: r => r.quantite_rebut > 0 ? <span className="text-red-400 font-mono">{fmt.num(r.quantite_rebut)}</span> : <span className="text-zinc-600">—</span> },
              { key: "date_saisie",      label: "Date saisie", render: r => fmt.date(r.date_saisie) },
              { key: "observations",     label: "Observations",render: r => <span className="text-zinc-500 text-xs">{r.observations || "—"}</span> },
            ]}
            rows={data}
          />
        )}
      </Card>

      {/* ── Saisie Modal */}
      <Modal open={modal} title="Saisie de Production" onClose={() => setModal(false)}>
        <div className="space-y-3">
          <Select
            label="Ordre de Fabrication *"
            value={form.of}
            onChange={e => setForm(f => ({ ...f, of: e.target.value }))}
          >
            <option value="">-- Sélectionner un OF --</option>
            {ofs.map(of => (
              <option key={of._id} value={of._id}>
                {of.numero} — {of.article?.libelle} [{of.statut}]
              </option>
            ))}
          </Select>

          {selectedOF && (
            <div className="bg-zinc-800/60 rounded-lg p-3 text-xs border border-zinc-700 space-y-1">
              <div className="text-zinc-400">
                Produit : <span className="text-zinc-200">{selectedOF.article?.code} — {selectedOF.article?.libelle}</span>
              </div>
              <div className="text-zinc-400">
                Qté lancée : <span className="font-mono text-zinc-200">{selectedOF.quantite_lancee}</span>
                {" | "}
                Déjà réalisée : <span className="font-mono text-emerald-400">{selectedOF.quantite_realisee ?? 0}</span>
                {" | "}
                Restant : <span className="font-mono text-amber-400">{selectedOF.quantite_lancee - (selectedOF.quantite_realisee ?? 0)}</span>
              </div>
              <div className="text-zinc-400">Statut : <Badge label={selectedOF.statut} /></div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Qté produite *"
              type="number"
              min="1"
              value={form.quantite_realisee}
              onChange={e => setForm(f => ({ ...f, quantite_realisee: e.target.value }))}
            />
            <Input
              label="Qté rebut"
              type="number"
              min="0"
              value={form.quantite_rebut}
              onChange={e => setForm(f => ({ ...f, quantite_rebut: e.target.value }))}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-zinc-400">Observations</label>
            <textarea
              className="bg-zinc-800 border border-zinc-700 text-zinc-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-500 resize-none h-16 placeholder-zinc-600"
              placeholder="Incidents, remarques…"
              value={form.observations}
              onChange={e => setForm(f => ({ ...f, observations: e.target.value }))}
            />
          </div>

          <p className="text-xs text-zinc-500">L'avancement de l'OF est mis à jour automatiquement. L'OF passe à "terminé" quand la quantité lancée est atteinte.</p>
        </div>
        <div className="flex gap-2 mt-4">
          <Btn onClick={submit}>Enregistrer</Btn>
          <Btn variant="secondary" onClick={() => setModal(false)}>Annuler</Btn>
        </div>
      </Modal>
    </div>
  );
}
