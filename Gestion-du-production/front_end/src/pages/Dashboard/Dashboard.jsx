import React, { useEffect, useState } from "react";
import { useKeycloak } from "@react-keycloak/web";
import useAxiosPrivate from "../../api/useAxiosPrivate";
import { fmt } from "../../components/ui/Fmt";
import { PageHeader } from "../../components/ui/Layout";
import { Card, KpiCard } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";

export default function Dashboard() {
  const { keycloak, initialized } = useKeycloak();
  const axiosPrivate = useAxiosPrivate();

  const [data, setData] = useState(null);
  const [alertes, setAlertes] = useState([]);
  const [taux, setTaux] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!initialized || !keycloak.authenticated) return;

    const fetchData = async () => {
  setLoading(true);
  setError(null);
  try {
    const [kpiRes, alertRes, tauxRes] = await Promise.all([
      axiosPrivate.get("/api/reporting/dashboard"),
      axiosPrivate.get("/api/stocks/alertes"),
      axiosPrivate.get("/api/reporting/taux-service"),
    ]);

    // 🔹 FIX: unwrap the data field
    setData(kpiRes.data.data ?? {});
    setAlertes(alertRes.data.data ?? []);
    setTaux(tauxRes.data.data ?? {});
  } catch (err) {
    console.error("Dashboard fetch error:", err);
    setError("Impossible de charger les données du tableau de bord.");
  } finally {
    setLoading(false);
  }
};

    fetchData();
  }, [initialized, keycloak.authenticated, axiosPrivate]);

  if (!initialized || loading) return <Spinner />;

  if (error)
    return (
      <div className="flex items-center justify-center h-40">
        <p className="text-red-400 text-sm">{error}</p>
      </div>
    );

  return (
    <div className="space-y-6">
      <PageHeader title="Tableau de Bord" subtitle="Vue d'ensemble de la production" />

      {/* 🔹 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="OF en cours"
          value={data?.of_en_cours ?? 0}
          icon="of"
          color="text-violet-400"
        />
        <KpiCard
          label="OA en attente"
          value={data?.oa_en_attente ?? 0}
          icon="oa"
          color="text-amber-400"
        />
        <KpiCard
          label="Commandes ouvertes"
          value={data?.commandes_ouvertes ?? 0}
          icon="commandes"
          color="text-sky-400"
        />
        <KpiCard
          label="Alertes stock"
          value={data?.alertes_stock ?? 0}
          icon="alert"
          color="text-red-400"
        />
      </div>

      {/* 🔹 Taux de Service & Alertes Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Taux de service */}
        <Card className="p-5">
          <h2 className="text-sm font-semibold text-zinc-400 mb-4 uppercase tracking-wider">
            Taux de service
          </h2>
          {taux ? (
            <div className="space-y-3">
              <span className="text-4xl font-bold text-white font-mono">
                {taux?.taux_service ?? 0}
                <span className="text-xl text-zinc-500">%</span>
              </span>
              <div className="w-full bg-zinc-800 rounded-full h-2">
                <div
                  className="bg-amber-500 h-2 rounded-full transition-all"
                  style={{ width: `${Math.min(taux?.taux_service ?? 0, 100)}%` }}
                />
              </div>
              <p className="text-xs text-zinc-500">
                {taux?.livrees_a_temps ?? 0} livrées à temps / {taux?.total_commandes ?? 0} commandes
              </p>
            </div>
          ) : (
            <p className="text-zinc-600 text-sm">Pas de données</p>
          )}
        </Card>

        {/* Alertes stock critique */}
        <Card className="p-5">
          <h2 className="text-sm font-semibold text-zinc-400 mb-4 uppercase tracking-wider">
            Alertes stock critique
          </h2>
          {alertes.length ? (
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {alertes.map((a, i) => (
                <div key={i} className="flex items-center justify-between text-sm">
                  <span className="text-zinc-300 font-mono">{a.article?.code ?? "?"}</span>
                  <span className="text-zinc-500 truncate mx-2">{a.article?.libelle ?? "?"}</span>
                  <span className="text-red-400 font-semibold whitespace-nowrap">
                    {fmt.num(a.quantite_disponible ?? 0)} u
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-zinc-600 text-sm">Aucune alerte</p>
          )}
        </Card>
      </div>
    </div>
  );
}