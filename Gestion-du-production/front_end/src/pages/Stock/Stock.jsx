import React, { useEffect, useState } from "react";
import useAxiosPrivate from "../../api/useAxiosPrivate.js";
import { PageHeader } from "../../components/ui/Layout";
import { Card } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";
import { Table } from "../../components/ui/Table";
import { Badge } from "../../components/ui/Badge";
import { Btn } from "../../components/ui/Form";
import { Icon } from "../../components/ui/Icons";
import { Icons } from "../../components/ui/Icons";
import { Input } from "../../components/ui/Form";
import { Modal } from "../../components/ui/Layout";
import { fmt } from "../../components/ui/Fmt";
import { useKeycloak } from "@react-keycloak/web";

export default function Stocks() {
  const axiosPrivate = useAxiosPrivate();
  const { keycloak, initialized } = useKeycloak();

  const [stocks, setStocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [selected, setSelected] = useState(null); // stock entry being adjusted
  const [quantite, setQuantite] = useState(0);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  // Fetch all stocks
  const fetchStocks = async () => {
    setLoading(true);
    try {
      const res = await axiosPrivate.get("/api/stocks");
      // ensure data is an array
      setStocks(Array.isArray(res.data) ? res.data : res.data.data ?? []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!initialized || !keycloak.authenticated) return;
    fetchStocks();
  }, [axiosPrivate, initialized, keycloak.authenticated]);

  // Open modal to adjust stock
  const openAdjust = (stock) => {
    setSelected(stock);
    setQuantite(stock.quantite_disponible);
    setNotes("");
    setModal(true);
  };

  // Submit stock adjustment
  const submitAjustement = async () => {
    if (!selected) return;
    if (quantite < 0) return alert("La quantité ne peut pas être négative");

    setSaving(true);
    try {
      await axiosPrivate.post("/api/stocks/ajustement", {
        article: selected.article._id,
        quantite_nouvelle: Number(quantite),
        notes: notes || "Ajustement manuel",
      });
      await fetchStocks();
      setModal(false);
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div className="space-y-4">
      <PageHeader title="Stocks" subtitle="État des stocks en temps réel" />

      <Card>
        <Table
          columns={[
            {
              key: "code",
              label: "Code",
              render: r => <span className="font-mono text-amber-400">{r.article?.code}</span>,
            },
            { key: "article", label: "Article", render: r => r.article?.libelle },
            { key: "unite", label: "Unité", render: r => r.article?.unite },
            {
              key: "quantite_disponible",
              label: "Disponible",
              render: r => (
                <span className={
                  r.quantite_disponible <= (r.article?.stock_securite ?? 0) 
                    ? "text-red-400 font-bold" 
                    : "text-zinc-300"
                }>
                  {fmt.num(r.quantite_disponible)}
                </span>
              ),
            },
            {
              key: "stock_securite",
              label: "Stock Sécu.",
              render: r => fmt.num(r.article?.stock_securite ?? 0),
            },
            {
              key: "alert",
              label: "Alerte",
              render: r =>
                r.quantite_disponible <= (r.article?.stock_securite ?? 0)
                  ? <Badge label="Critique" color="red" />
                  : <Badge label="OK" color="green" />,
            },
          ]}
          rows={stocks}
          onAction={r => (
            <Btn size="xs" onClick={() => openAdjust(r)}>
              <Icon d={Icons.refresh} size={12} /> Ajuster
            </Btn>
          )}
        />
      </Card>

      {/* Adjust stock modal */}
      <Modal
        open={modal}
        title={`Ajuster stock — ${selected?.article?.code ?? ""}`}
        onClose={() => setModal(false)}
      >
        <div className="space-y-4">
          <div className="bg-zinc-800 rounded-lg p-4 text-sm space-y-1">
            <p className="text-zinc-400">
              Article : <span className="text-zinc-200">{selected?.article?.libelle}</span>
            </p>
            <p className="text-zinc-400">
              Stock actuel : <span className="text-amber-400 font-mono font-bold">{fmt.num(selected?.quantite_disponible)}</span>
            </p>
            <p className="text-zinc-400">
              Stock sécurité : <span className="text-zinc-200">{fmt.num(selected?.article?.stock_securite ?? 0)}</span>
            </p>
          </div>

          <Input
            label="Nouvelle quantité"
            type="number"
            value={quantite}
            onChange={e => setQuantite(e.target.value)}
          />

          <Input
            label="Notes (optionnel)"
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="Ex: inventaire annuel, correction saisie..."
          />
        </div>

        <div className="flex justify-end gap-2 mt-5">
          <Btn variant="secondary" onClick={() => setModal(false)}>Annuler</Btn>
          <Btn onClick={submitAjustement} disabled={saving}>
            {saving ? "Enregistrement..." : "Confirmer ajustement"}
          </Btn>
        </div>
      </Modal>
    </div>
  );
}