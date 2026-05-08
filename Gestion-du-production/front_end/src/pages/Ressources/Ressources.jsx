import React, { useEffect, useState } from "react";
import useAxiosPrivate from "../../api/useAxiosPrivate";
import { fmt } from "../../components/ui/Fmt";
import { PageHeader, Modal } from "../../components/ui/Layout";
import { Card } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";
import { Table } from "../../components/ui/Table";
import { Badge } from "../../components/ui/Badge";
import { Icons, Icon } from "../../components/ui/Icons";
import { Btn, Input, Select } from "../../components/ui/Form";
import { useKeycloak } from "@react-keycloak/web";

export default function Ressources() {
  const axiosPrivate = useAxiosPrivate();
  const { keycloak, initialized } = useKeycloak();

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);

  const [form, setForm] = useState({
    code: "",
    libelle: "",
    type: "machine",
    capacite_journaliere: 8,
    cout_heure: 0,
    actif: true,
    taux_utilisation: 100,
  });

  // ------------------- Fetch ressources -------------------
  const fetchRessources = async () => {
    setLoading(true);
    try {
      const res = await axiosPrivate.get("/api/ressources");
      setData(
        Array.isArray(res.data)
          ? res.data
          : res.data.ressources ?? res.data.data ?? []
      );
    } catch (err) {
      console.error("Error fetching ressources:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!initialized || !keycloak.authenticated) return;
    fetchRessources();
  }, [axiosPrivate, initialized, keycloak.authenticated]);

  // ------------------- Submit new resource -------------------
  const submit = async () => {
    try {
      // --- Validation ---
      if (!form.code.trim() || !form.libelle.trim()) {
        return alert("Le code et le libellé sont obligatoires !");
      }

      const capaciteJour = parseFloat(form.capacite_journaliere);
      if (isNaN(capaciteJour) || capaciteJour <= 0) {
        return alert("La capacité journalière doit être un nombre positif !");
      }

      const payload = {
        code: form.code.toUpperCase().trim(),
        libelle: form.libelle.trim(),
        type: form.type,
        capacite_journaliere: capaciteJour,
        cout_heure: parseFloat(form.cout_heure) || 0,
        actif: form.actif,
        taux_utilisation: parseFloat(form.taux_utilisation) || 100,
      };

      await axiosPrivate.post("/api/ressources", payload);
      fetchRessources();
      setModal(false);
      setForm({
        code: "",
        libelle: "",
        type: "machine",
        capacite_journaliere: 8,
        cout_heure: 0,
        actif: true,
        taux_utilisation: 100,
      });
    } catch (err) {
      console.error("Full error:", err.response?.data);
      alert(err.response?.data?.message || err.message);
    }
  };

  // ------------------- Render -------------------
  return (
    <div className="space-y-4">
      <PageHeader
        title="Ressources"
        subtitle="Machines, postes et main d'œuvre"
        action={
          <Btn onClick={() => setModal(true)}>
            <Icon d={Icons.plus} size={14} /> Nouvelle ressource
          </Btn>
        }
      />

      <Card>
        {loading ? (
          <Spinner />
        ) : (
          <Table
            columns={[
              {
                key: "code",
                label: "Code",
                render: (r) => (
                  <span className="font-mono text-amber-400">{r.code}</span>
                ),
              },
              { key: "libelle", label: "Libellé" },
              {
                key: "type",
                label: "Type",
                render: (r) => <Badge label={r.type} />,
              },
              {
                key: "capacite_journaliere",
                label: "Cap./jour (h)",
                render: (r) => fmt.num(r.capacite_journaliere),
              },
              {
                key: "capacite_hebdomadaire",
                label: "Cap./sem (h)",
                render: (r) => fmt.num(r.capacite_hebdomadaire),
              },
              {
                key: "taux_utilisation",
                label: "Taux util.",
                render: (r) => fmt.pct(r.taux_utilisation),
              },
              {
                key: "cout_heure",
                label: "Coût/h",
                render: (r) => fmt.euro(r.cout_heure),
              },
              {
                key: "actif",
                label: "Statut",
                render: (r) => (
                  <Badge label={r.actif ? "actif" : "inactif"} />
                ),
              },
            ]}
            rows={data || []}
          />
        )}
      </Card>

      <Modal open={modal} title="Nouvelle ressource" onClose={() => setModal(false)}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Code"
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value })}
            placeholder="PRESSE-01"
            required
          />
          <Select
            label="Type"
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value })}
          >
            <option value="machine">Machine</option>
            <option value="poste">Poste</option>
            <option value="main_oeuvre">Main d'œuvre</option>
          </Select>
          <div className="sm:col-span-2">
            <Input
              label="Libellé"
              value={form.libelle}
              onChange={(e) => setForm({ ...form, libelle: e.target.value })}
              required
            />
          </div>
          <Input
            label="Capacité jour (h)"
            type="number"
            value={form.capacite_journaliere}
            onChange={(e) =>
              setForm({ ...form, capacite_journaliere: e.target.value })
            }
            required
          />
          <Input
            label="Coût/heure (€)"
            type="number"
            value={form.cout_heure}
            onChange={(e) => setForm({ ...form, cout_heure: e.target.value })}
          />
        </div>
        <div className="flex justify-end gap-2 mt-5">
          <Btn variant="secondary" onClick={() => setModal(false)}>
            Annuler
          </Btn>
          <Btn onClick={submit}>Créer</Btn>
        </div>
      </Modal>
    </div>
  );
}