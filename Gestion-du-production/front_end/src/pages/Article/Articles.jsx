import React, { useEffect, useState } from "react";
import useAxiosPrivate from "../../api/useAxiosPrivate";
import { fmt } from "../../components/ui/Fmt";
import { PageHeader } from "../../components/ui/Layout";
import { Card } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";
import { Table } from "../../components/ui/Table";
import { Badge } from "../../components/ui/Badge";
import { Icons, Icon } from "../../components/ui/Icons";
import { Btn, Input, Select } from "../../components/ui/Form";
import { Modal } from "../../components/ui/Layout";

import { useKeycloak } from "@react-keycloak/web";

export default function Articles() {
  const axiosPrivate = useAxiosPrivate();
  const { keycloak, initialized } = useKeycloak();

  const EMPTY_FORM = {
    code: "", libelle: "", type: "PF", unite: "U",
    delai_approvisionnement: 0, stock_securite: 0,
    stock_minimum: 0, lot_minimum: 1,
    cout_unitaire: 0, fournisseur_principal: "",
  };

  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editTarget, setEditTarget] = useState(null); // null = create
  const [filter, setFilter] = useState("");

  const [form, setForm] = useState({ ...EMPTY_FORM });

  // 🔹 Fetch Articles
  const fetchArticles = async () => {
    setLoading(true);
    try {
      const res = await axiosPrivate.get("/api/articles");
      setArticles(
        Array.isArray(res.data)
          ? res.data
          : res.data.articles ?? res.data.data ?? []
      );
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!initialized || !keycloak.authenticated) return;
    fetchArticles();
  }, [initialized, keycloak.authenticated]);

  const openCreate = () => {
    setEditTarget(null);
    setForm({ ...EMPTY_FORM });
    setModal(true);
  };

  const openEdit = (a) => {
    setEditTarget(a);
    setForm({
      code: a.code,
      libelle: a.libelle,
      type: a.type,
      unite: a.unite,
      delai_approvisionnement: a.delai_approvisionnement ?? 0,
      stock_securite: a.stock_securite ?? 0,
      stock_minimum: a.stock_minimum ?? 0,
      lot_minimum: a.lot_minimum ?? 1,
      cout_unitaire: a.cout_unitaire ?? 0,
      fournisseur_principal: a.fournisseur_principal ?? "",
    });
    setModal(true);
  };

  // 🔹 Submit create or update
  const submit = async () => {
    if (!form.code || !form.libelle) return alert("Code et libellé obligatoires");
    if ((form.lot_minimum ?? 1) < 1) return alert("Le lot minimum doit être ≥ 1");

    try {
      if (editTarget) {
        await axiosPrivate.put(`/api/articles/${editTarget._id}`, form);
      } else {
        await axiosPrivate.post("/api/articles", form);
      }
      await fetchArticles();
      setModal(false);
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || err.message);
    }
  };

  // 🔹 Toggle actif
  const toggleActif = async (id, actif) => {
    try {
      await axiosPrivate.put(`/api/articles/${id}`, {
        actif: !actif,
      });
      fetchArticles();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || err.message);
    }
  };

  // 🔹 Filter
  const rows = articles.filter(
    (a) =>
      !filter ||
      a.code?.toUpperCase().includes(filter.toUpperCase()) ||
      a.libelle?.toLowerCase().includes(filter.toLowerCase())
  );

  if (loading) return <Spinner />;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Articles"
        subtitle="Matières premières, semi-finis et produits finis"
        action={
          <Btn onClick={openCreate}>
            <Icon d={Icons.plus} size={14} /> Nouvel article
          </Btn>
        }
      />

      <Card>
        <div className="p-4 border-b border-zinc-800">
          <Input
            placeholder="Rechercher par code ou libellé…"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </div>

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
            { key: "type", label: "Type", render: (r) => <Badge label={r.type} /> },
            { key: "unite", label: "Unité" },
            {
              key: "delai_approvisionnement",
              label: "Délai (j)",
              render: (r) => fmt.num(r.delai_approvisionnement),
            },
            {
              key: "stock_securite",
              label: "Stock sécu.",
              render: (r) => fmt.num(r.stock_securite),
            },
            {
              key: "stock_minimum",
              label: "Stock min.",
              render: (r) => fmt.num(r.stock_minimum),
            },
            {
              key: "lot_minimum",
              label: "Lot",
              render: (r) => (
                <span className="font-mono text-emerald-400 font-semibold">{r.lot_minimum ?? 1}</span>
              ),
            },
            {
              key: "cout_unitaire",
              label: "Coût",
              render: (r) => fmt.euro(r.cout_unitaire),
            },
            {
              key: "fournisseur_principal",
              label: "Fournisseur",
              render: (r) => (
                <span className="text-zinc-300">
                  {r.fournisseur_principal || "-"}
                </span>
              ),
            },
            {
              key: "actif",
              label: "Statut",
              render: (r) => (
                <Badge label={r.actif ? "actif" : "inactif"} />
              ),
            },
          ]}
          rows={rows}
          onAction={(r) => (
            <div className="flex gap-1">
              <Btn variant="secondary" size="xs" onClick={() => openEdit(r)}>
                Modifier
              </Btn>
              <Btn
                variant={r.actif ? "danger" : "success"}
                size="xs"
                onClick={() => toggleActif(r._id, r.actif)}
              >
                {r.actif ? "Désactiver" : "Activer"}
              </Btn>
            </div>
          )}
        />
      </Card>



      {/* MODAL */}
      <Modal
        open={modal}
        title={editTarget ? `Modifier — ${editTarget.code}` : "Nouvel article"}
        onClose={() => setModal(false)}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Code"
            value={form.code}
            readOnly={!!editTarget}
            onChange={(e) =>
              setForm({ ...form, code: e.target.value.toUpperCase() })
            }
          />

          <Select
            label="Type"
            value={form.type}
            onChange={(e) =>
              setForm({ ...form, type: e.target.value })
            }
          >
            <option value="PF">PF — Produit Fini</option>
            <option value="SF">SF — Semi-Fini</option>
            <option value="MP">MP — Matière Première</option>
          </Select>

          <Select
            label="Unité"
            value={form.unite}
            onChange={(e) =>
              setForm({ ...form, unite: e.target.value })
            }
          >
            <option value="U">U — Unité</option>
            <option value="KG">KG — Kilogramme</option>
            <option value="L">L — Litre</option>
          </Select>

          <div className="sm:col-span-2">
            <Input
              label="Libellé"
              value={form.libelle}
              onChange={(e) =>
                setForm({ ...form, libelle: e.target.value })
              }
            />
          </div>

          <Input
            label="Délai approvisionnement (j)"
            type="number"
            value={form.delai_approvisionnement}
            onChange={(e) =>
              setForm({
                ...form,
                delai_approvisionnement: Number(e.target.value),
              })
            }
          />

          <Input
            label="Stock sécurité"
            type="number"
            value={form.stock_securite}
            onChange={(e) =>
              setForm({
                ...form,
                stock_securite: Number(e.target.value),
              })
            }
          />

          <Input
            label="Stock minimum"
            type="number"
            value={form.stock_minimum}
            onChange={(e) =>
              setForm({
                ...form,
                stock_minimum: Number(e.target.value),
              })
            }
          />

          <Input
            label="Lot minimum"
            type="number"
            value={form.lot_minimum}
            onChange={(e) =>
              setForm({
                ...form,
                lot_minimum: Number(e.target.value),
              })
            }
          />

          <Input
            label="Coût unitaire"
            type="number"
            value={form.cout_unitaire}
            onChange={(e) =>
              setForm({
                ...form,
                cout_unitaire: Number(e.target.value),
              })
            }
          />

          <div className="sm:col-span-2">
            <Input
              label="Fournisseur principal"
              value={form.fournisseur_principal}
              onChange={(e) =>
                setForm({
                  ...form,
                  fournisseur_principal: e.target.value,
                })
              }
            />
          </div>
        </div>

        <Btn onClick={submit} className="mt-4">
          {editTarget ? "Enregistrer" : "Ajouter"}
        </Btn>
      </Modal>
    </div>
  );
}