import React, { useState, useEffect } from "react";
import useAxiosPrivate from "../../api/useAxiosPrivate";

import {fmt} from "../../components/ui/Fmt";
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

export default function CBN() {
  const axiosPrivate = useAxiosPrivate();
  const { keycloak, initialized } = useKeycloak();

  const [runs, setRuns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [launching, setLaunching] = useState(false);
  const [horizon, setHorizon] = useState(12);
  const [selectedRun, setSelectedRun] = useState(null);
  const [resultats, setResultats] = useState(null);
  const [loadingRes, setLoadingRes] = useState(false);

  // Fetch runs history
  const fetchRuns = async () => {
    setLoading(true);
    try {
      const res = await axiosPrivate.get("/api/cbn/runs");
      setRuns(Array.isArray(res.data) ? res.data : res.data.ressources ?? res.data.data ?? []);
    } catch (err) {
      console.error("Error fetching CBN runs:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!initialized || !keycloak.authenticated) return;
    fetchRuns();
  }, [axiosPrivate]);

  // Launch CBN
  const lancer = async () => {
    setLaunching(true);
    try {
      const res = await axiosPrivate.post("/api/cbn/lancer", { horizon_semaines: horizon });
      alert(`CBN démarré — Run ID: ${res.data.run_id}`);
      setTimeout(fetchRuns, 3000);
    } catch (err) {
      alert(err.message);
    } finally {
      setLaunching(false);
    }
  };

  // View CBN results
  const voirResultats = async (run_id) => {
    setSelectedRun(run_id);
    setLoadingRes(true);
    try {
      const res = await axiosPrivate.get(`/api/cbn/resultats/${run_id}`);
      setResultats(res.data);
    } catch (err) {
      alert(err.message);
    } finally {
      setLoadingRes(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Calcul des Besoins Nets (CBN/MRP)"
        subtitle="Moteur de planification des besoins en composants"
      />

      {/* Launch CBN */}
      <Card className="p-5">
        <h2 className="text-sm font-semibold text-zinc-400 mb-4 uppercase tracking-wider">Lancer un calcul</h2>
        <div className="flex items-end gap-4">
          <div className="w-48">
            <Input
              label="Horizon (semaines)"
              type="number"
              min={4}
              max={52}
              value={horizon}
              onChange={e => setHorizon(+e.target.value)}
            />
          </div>
          <Btn onClick={lancer} disabled={launching} size="md">
            <Icon d={Icons.cbn} size={14} />
            {launching ? "Lancement…" : "Lancer le CBN"}
          </Btn>
        </div>
      </Card>

      {/* Runs history */}
      <Card>
        <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">Historique des runs</h2>
          <Btn variant="ghost" size="xs" onClick={fetchRuns}>
            <Icon d={Icons.refresh} size={14} />Actualiser
          </Btn>
        </div>
        {loading ? <Spinner /> : (
          <Table
            columns={[
              { key: "run_id", label: "Run ID", render: r => <span className="font-mono text-xs text-zinc-500">{r.run_id?.slice(0, 8)}…</span> },
              { key: "date_lancement", label: "Date", render: r => new Date(r.date_lancement).toLocaleString() },
              { key: "statut", label: "Statut", render: r => <Badge label={r.statut} /> },
              { key: "articles_traites", label: "Articles", render: r => r.articles_traites?.toLocaleString() || 0 },
              { key: "of_generes", label: "OF générés", render: r => <span className="text-violet-400 font-mono">{r.of_generes?.toLocaleString() || 0}</span> },
              { key: "oa_generes", label: "OA générés", render: r => <span className="text-sky-400 font-mono">{r.oa_generes?.toLocaleString() || 0}</span> },
              { key: "duree_ms", label: "Durée", render: r => r.duree_ms ? `${(r.duree_ms / 1000).toFixed(1)}s` : "—" },
            ]}
            rows={runs || []}
            onAction={r => r.statut === "termine" ? (
              <Btn variant="secondary" size="xs" onClick={() => voirResultats(r.run_id)}>Résultats</Btn>
            ) : null}
          />
        )}
      </Card>

      {/* CBN Results */}
      {selectedRun && (
        <Card>
          <div className="p-4 border-b border-zinc-800">
            <h2 className="text-sm font-semibold text-white">
              Résultats — <span className="font-mono text-zinc-500 text-xs">{selectedRun.slice(0, 8)}…</span>
            </h2>
          </div>
          {loadingRes ? <Spinner /> : (
            <Table
              columns={[
                { key: "article", label: "Article", render: r => <span className="font-mono text-amber-400">{r.article?.code}</span> },
                { key: "libelle", label: "Libellé", render: r => r.article?.libelle },
                { key: "semaines", label: "Semaines traitées", render: r => r.semaines?.length || 0 },
                { key: "of", label: "OF proposés", render: r => <span className="text-violet-400 font-mono">{r.of_proposes?.length || 0}</span> },
                { key: "oa", label: "OA proposés", render: r => <span className="text-sky-400 font-mono">{r.oa_proposes?.length || 0}</span> },
              ]}
              rows={resultats || []}
            />
          )}
        </Card>
      )}
    </div>
  );
}