import { useEffect, useState } from "react";
import useAxiosPrivate from "../../api/useAxiosPrivate";

// UI Components (adjust paths if needed)
import {PageHeader} from "../../components/ui/Layout";
import {Card} from "../../components/ui/Card";
import {Spinner} from "../../components/ui/Spinner";
import {Table} from "../../components/ui/Table";
import {Badge} from "../../components/ui/Badge";
import { Icons } from "../../components/ui/Icons";
import { Btn } from "../../components/ui/Form";
import { Icon } from "../../components/ui/Icons";
import { Input } from "../../components/ui/Form";
import { Modal } from "../../components/ui/Layout";
import { Select } from "../../components/ui/Form";

import { useKeycloak } from "@react-keycloak/web";
// Utils
import {fmt} from "../../components/ui/Fmt";

export default function Reporting() {
  const axiosPrivate = useAxiosPrivate();
  const { keycloak, initialized } = useKeycloak();

  const [charges, setCharges] = useState([]);
  const [couverture, setCouverture] = useState([]);
  const [encours, setEncours] = useState([]);

  const [loadingCharges, setLoadingCharges] = useState(true);
  const [loadingCouv, setLoadingCouv] = useState(true);
  const [loadingEncours, setLoadingEncours] = useState(true);

  useEffect(() => {
    if (!initialized || !keycloak.authenticated) return;
    let isMounted = true;

    const fetchCharges = async () => {
      try {
        const res = await axiosPrivate.get("/api/reporting/charges");
        if (isMounted) setCharges(Array.isArray(res.data) ? res.data : res.data.ressources ?? res.data.data ?? []);
      } catch (err) {
        console.error(err);
        alert("Erreur chargement charges");
      } finally {
        if (isMounted) setLoadingCharges(false);
      }
    };

    const fetchCouverture = async () => {
      try {
        const res = await axiosPrivate.get("/api/reporting/couverture-stock");
        if (isMounted) setCouverture(Array.isArray(res.data) ? res.data : res.data.ressources ?? res.data.data ?? []);
      } catch (err) {
        console.error(err);
        alert("Erreur chargement couverture");
      } finally {
        if (isMounted) setLoadingCouv(false);
      }
    };

    const fetchEncours = async () => {
      try {
        const res = await axiosPrivate.get("/api/reporting/encours-of");
        if (isMounted) setEncours(Array.isArray(res.data) ? res.data : res.data.ressources ?? res.data.data ?? []);
      } catch (err) {
        console.error(err);
        alert("Erreur chargement encours");
      } finally {
        if (isMounted) setLoadingEncours(false);
      }
    };

    fetchCharges();
    fetchCouverture();
    fetchEncours();

    return () => { isMounted = false; };
  }, [axiosPrivate]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reporting & Analyse"
        subtitle="Indicateurs de performance industrielle"
      />

      {/* Charges */}
      <Card>
        <div className="p-4 border-b border-zinc-800">
          <h2 className="text-sm font-semibold text-white">
            Charges ressources vs capacité
          </h2>
        </div>

        {loadingCharges ? (
          <Spinner />
        ) : (
          <div className="p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(charges || []).map((r, i) => (
              <div key={i} className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-zinc-300">
                    {r.ressource?.libelle}
                  </span>
                  <span
                    className={`text-sm font-mono font-semibold ${
                      r.taux_charge > 100
                        ? "text-red-400"
                        : r.taux_charge > 80
                        ? "text-amber-400"
                        : "text-emerald-400"
                    }`}
                  >
                    {r.taux_charge}%
                  </span>
                </div>

                <div className="w-full bg-zinc-800 rounded-full h-1.5">
                  <div
                    className={`h-1.5 rounded-full ${
                      r.taux_charge > 100
                        ? "bg-red-500"
                        : r.taux_charge > 80
                        ? "bg-amber-500"
                        : "bg-emerald-500"
                    }`}
                    style={{ width: `${Math.min(r.taux_charge, 100)}%` }}
                  />
                </div>

                <p className="text-xs text-zinc-500">
                  {r.charge_totale}h / {r.capacite_hebdomadaire}h cap.
                </p>
              </div>
            ))}

            {(charges || []).length === 0 && (
              <p className="text-zinc-600 text-sm col-span-3">
                Aucune donnée de charge
              </p>
            )}
          </div>
        )}
      </Card>

      {/* Couverture stock */}
      <Card>
        <div className="p-4 border-b border-zinc-800">
          <h2 className="text-sm font-semibold text-white">
            Couverture de stock
          </h2>
        </div>

        {loadingCouv ? (
          <Spinner />
        ) : (
          <Table
            columns={[
              {
                key: "article",
                label: "Article",
                render: (r) => (
                  <span className="font-mono text-amber-400">
                    {r.article?.code}
                  </span>
                ),
              },
              {
                key: "libelle",
                label: "Libellé",
                render: (r) => r.article?.libelle,
              },
              {
                key: "quantite_disponible",
                label: "Stock",
                render: (r) => fmt.num(r.quantite_disponible),
              },
              {
                key: "jours_couverture",
                label: "Couverture (j)",
                render: (r) =>
                  r.jours_couverture ? (
                    <span className="font-mono">
                      {r.jours_couverture}j
                    </span>
                  ) : (
                    "—"
                  ),
              },
              {
                key: "alerte",
                label: "Alerte",
                render: (r) =>
                  r.alerte ? (
                    <Badge label="alerte" />
                  ) : (
                    <span className="text-emerald-400 text-xs">OK</span>
                  ),
              },
            ]}
            rows={couverture || []}
          />
        )}
      </Card>

      {/* Encours */}
      <Card>
        <div className="p-4 border-b border-zinc-800">
          <h2 className="text-sm font-semibold text-white">
            En-cours de fabrication
          </h2>
        </div>

        {loadingEncours ? (
          <Spinner />
        ) : (
          <div className="divide-y divide-zinc-800">
            {(encours || []).map((r, i) => (
              <div key={i} className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="font-mono text-amber-400 text-sm">
                    {r.ressource?.code}
                  </span>
                  <span className="text-zinc-300 text-sm">
                    {r.ressource?.libelle}
                  </span>
                  <span className="ml-auto text-xs text-zinc-500">
                    {r.charge_totale}h en charge
                  </span>
                </div>

                <div className="space-y-1">
                  {r.ofs?.slice(0, 3).map((of_, j) => (
                    <div
                      key={j}
                      className="flex items-center gap-3 text-xs text-zinc-500"
                    >
                      <span className="font-mono text-zinc-400">
                        {of_.numero}
                      </span>
                      <span>{of_.operation}</span>
                      <span className="ml-auto">
                        {of_.temps_prevu}h
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}

            {(encours || []).length === 0 && (
              <p className="text-zinc-600 text-sm p-4">
                Aucun en-cours
              </p>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}