import { useEffect, useState } from "react";
import useAxiosPrivate from "../../api/useAxiosPrivate";
import { PageHeader, Modal } from "../../components/ui/Layout";
import { Card } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";
import { Btn, Input, Select } from "../../components/ui/Form";
import { fmt } from "../../components/ui/Fmt";

// ── Constants ────────────────────────────────────────────────────────────────
const STATUT_META = {
  prepare:  { label: "Préparé",  cls: "text-amber-400 bg-amber-400/10 border-amber-400/20"        },
  expedie:  { label: "Expédié",  cls: "text-blue-400 bg-blue-400/10 border-blue-400/20"           },
  livre:    { label: "Livré",    cls: "text-emerald-400 bg-emerald-400/10 border-emerald-400/20"  },
  retourne: { label: "Retourné", cls: "text-red-400 bg-red-400/10 border-red-400/20"               },
};

function StatutBadge({ statut }) {
  const m = STATUT_META[statut] ?? { label: statut, cls: "text-zinc-400 bg-zinc-700/40 border-zinc-600" };
  return (
    <span className={`inline-block text-xs font-medium px-2 py-0.5 rounded-full border ${m.cls}`}>
      {m.label}
    </span>
  );
}

function LignesDetail({ lignes }) {
  if (!lignes?.length) return <p className="text-zinc-600 text-xs py-2">Aucune ligne.</p>;
  return (
    <div className="border border-zinc-700/50 rounded-md overflow-hidden">
      <table className="w-full text-xs">
        <thead>
          <tr className="bg-zinc-800/60 border-b border-zinc-700">
            <th className="text-left px-3 py-2 text-zinc-500 font-medium">Article</th>
            <th className="text-center px-3 py-2 text-zinc-500 font-medium">Qté livrée</th>
          </tr>
        </thead>
        <tbody>
          {lignes.map((l, i) => (
            <tr key={i} className="border-t border-zinc-800/40">
              <td className="px-3 py-2">
                <span className="font-mono text-amber-400">{l.article?.code ?? "—"}</span>
                <span className="text-zinc-400 ml-2">{l.article?.libelle ?? ""}</span>
              </td>
              <td className="px-3 py-2 text-center font-mono text-zinc-200">
                {l.quantite_livree} {l.article?.unite ?? ""}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function livraisonMontant(liv) {
  return Number(liv.montant_total) || 0;
}

// ── Excel Export (colored XLS via HTML) ───────────────────────────────────────
const STAT_XLS = {
  prepare:  { bg: "#FEF3C7", color: "#92400E", label: "Préparé"  },
  expedie:  { bg: "#DBEAFE", color: "#1E40AF", label: "Expédié"  },
  livre:    { bg: "#D1FAE5", color: "#065F46", label: "Livré"    },
  retourne: { bg: "#FEE2E2", color: "#991B1B", label: "Retourné" },
};

function exportXLS(data, filterStatut) {
  const now  = new Date().toLocaleString("fr-FR");
  const filtre = filterStatut ? (STAT_XLS[filterStatut]?.label ?? filterStatut) : "Toutes";
  const total  = data.reduce((s, l) => s + livraisonMontant(l), 0);

  const summaryRows = data.map(l => {
    const montant = livraisonMontant(l);
    const date    = l.date_livraison ? new Date(l.date_livraison).toLocaleDateString("fr-FR") : "—";
    const s       = STAT_XLS[l.statut] ?? { bg: "#F3F4F6", color: "#374151", label: l.statut };
    return `<tr>
      <td style="font-family:'Courier New',monospace;color:#B45309;font-weight:700;background:#FFFBEB">${l.numero ?? ""}</td>
      <td style="font-family:'Courier New',monospace;color:#374151">${l.commande?.numero ?? "—"}</td>
      <td style="font-weight:600;color:#111827">${l.commande?.client?.nom ?? "—"}</td>
      <td style="color:#6B7280;font-size:10px;font-family:'Courier New',monospace">${l.commande?.client?.code ?? ""}</td>
      <td style="font-family:'Courier New',monospace;color:#374151;text-align:center">${date}</td>
      <td style="color:#374151">${l.transporteur ?? ""}</td>
      <td style="font-family:'Courier New',monospace;color:#9CA3AF;font-size:10px">${l.numero_suivi ? `#${l.numero_suivi}` : ""}</td>
      <td style="text-align:center;font-weight:600;color:#374151">${l.lignes?.length ?? 0}</td>
      <td style="text-align:right;font-family:'Courier New',monospace;font-weight:700;color:#047857;background:#F0FDF4">${montant > 0 ? montant.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "—"}</td>
      <td style="text-align:center;background:${s.bg};color:${s.color};font-weight:700;font-size:10px;letter-spacing:0.04em">${s.label}</td>
    </tr>`;
  }).join("");

  const detailRows = data.flatMap(l => {
    return (l.lignes ?? []).map((ln, i) => {
      const prix    = ln.prix_unitaire ?? 0;
      const montLn  = (ln.quantite_livree ?? 0) * prix;
      const bg      = i % 2 === 0 ? "#FFFFFF" : "#F9FAFB";
      return `<tr>
        <td style="font-family:'Courier New',monospace;color:#B45309;font-weight:700;background:#FFFBEB">${l.numero ?? ""}</td>
        <td style="font-weight:600;color:#111827">${l.commande?.client?.nom ?? "—"}</td>
        <td style="font-family:'Courier New',monospace;color:#B45309;background:${bg}">${ln.article?.code ?? "—"}</td>
        <td style="color:#374151;background:${bg}">${ln.article?.libelle ?? "—"}</td>
        <td style="text-align:center;color:#6B7280;background:${bg}">${ln.article?.unite ?? "U"}</td>
        <td style="text-align:right;font-family:'Courier New',monospace;font-weight:600;color:#111827;background:${bg}">${ln.quantite_livree ?? 0}</td>
        <td style="text-align:right;font-family:'Courier New',monospace;color:#6B7280;background:${bg}">${prix > 0 ? prix.toLocaleString("fr-FR", { minimumFractionDigits: 2 }) : "—"}</td>
        <td style="text-align:right;font-family:'Courier New',monospace;font-weight:700;color:#047857;background:#F0FDF4">${montLn > 0 ? montLn.toLocaleString("fr-FR", { minimumFractionDigits: 2 }) : "—"}</td>
      </tr>`;
    });
  }).join("");

  const TH = (txt, extra = "") =>
    `<td style="background:#0F172A;color:rgba(255,255,255,0.85);font-weight:700;font-size:10px;text-transform:uppercase;letter-spacing:0.07em;padding:9px 10px;border:1px solid #0F172A${extra ? `;${extra}` : ""}">${txt}</td>`;

  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office"
  xmlns:x="urn:schemas-microsoft-com:office:excel"
  xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="UTF-8">
<!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets>
  <x:ExcelWorksheet><x:Name>Livraisons</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet>
</x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]-->
<style>
  * { font-family: Calibri, 'Segoe UI', Arial, sans-serif; font-size: 11px; }
  td { padding: 7px 10px; border: 1px solid #E5E7EB; vertical-align: middle; }
  tr:nth-child(even) td { background-color: #F8FAFC; }
  tr:nth-child(odd) td { background-color: #FFFFFF; }
</style>
</head>
<body>
<table cellspacing="0" cellpadding="0">

  <!-- ── Document header ── -->
  <tr>
    <td colspan="10" style="background:#0F172A;color:#F59E0B;font-size:18px;font-weight:800;padding:18px 16px;letter-spacing:-0.02em;border:none">
      GMPP &nbsp;<span style="color:rgba(255,255,255,0.3);font-weight:300;font-size:14px">|</span>&nbsp; <span style="color:#fff;font-size:14px;font-weight:400">Rapport de Livraisons</span>
    </td>
  </tr>
  <tr>
    <td colspan="10" style="background:#1E293B;color:rgba(255,255,255,0.45);font-size:10px;padding:8px 16px;border:none">
      Généré le : <b style="color:rgba(255,255,255,0.7)">${now}</b> &nbsp;·&nbsp; Filtre : <b style="color:rgba(255,255,255,0.7)">${filtre}</b> &nbsp;·&nbsp; ${data.length} livraison(s) &nbsp;·&nbsp; Total : <b style="color:#F59E0B">${total.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €</b>
    </td>
  </tr>
  <tr><td colspan="10" style="background:#F59E0B;height:3px;padding:0;border:none"></td></tr>
  <tr><td colspan="10" style="border:none;padding:8px"></td></tr>

  <!-- ── Section 1 : Summary ── -->
  <tr><td colspan="10" style="background:#F59E0B;color:#000;font-weight:800;font-size:12px;padding:8px 12px;letter-spacing:0.05em;text-transform:uppercase;border:1px solid #F59E0B">LISTE DES LIVRAISONS</td></tr>
  <tr>
    ${TH("N° Livraison")}
    ${TH("N° Commande")}
    ${TH("Client")}
    ${TH("Code Client")}
    ${TH("Date Livraison", "text-align:center")}
    ${TH("Transporteur")}
    ${TH("N° Suivi")}
    ${TH("Articles", "text-align:center")}
    ${TH("Montant (€)", "text-align:right")}
    ${TH("Statut", "text-align:center")}
  </tr>
  ${summaryRows}
  <tr>
    <td colspan="7" style="background:#0F172A;color:rgba(255,255,255,0.6);font-size:10px;font-weight:600;text-transform:uppercase;text-align:right;letter-spacing:0.06em;border:1px solid #0F172A">TOTAL GÉNÉRAL</td>
    <td style="background:#0F172A;color:#fff;text-align:center;font-weight:700;border:1px solid #0F172A">${data.length}</td>
    <td style="background:#0F172A;color:#F59E0B;text-align:right;font-family:'Courier New',monospace;font-weight:800;font-size:13px;border:1px solid #0F172A">${total.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €</td>
    <td style="background:#0F172A;border:1px solid #0F172A"></td>
  </tr>

  <tr><td colspan="10" style="border:none;padding:10px"></td></tr>

  <!-- ── Section 2 : Lines detail ── -->
  <tr><td colspan="8" style="background:#F59E0B;color:#000;font-weight:800;font-size:12px;padding:8px 12px;letter-spacing:0.05em;text-transform:uppercase;border:1px solid #F59E0B">DÉTAIL DES LIGNES LIVRÉES</td></tr>
  <tr>
    ${TH("N° Livraison")}
    ${TH("Client")}
    ${TH("Code Article")}
    ${TH("Désignation")}
    ${TH("Unité", "text-align:center")}
    ${TH("Qté Livrée", "text-align:right")}
    ${TH("Prix Unit. (€)", "text-align:right")}
    ${TH("Montant (€)", "text-align:right")}
  </tr>
  ${detailRows}

  <tr><td colspan="8" style="border:none;padding:6px"></td></tr>
  <tr>
    <td colspan="8" style="background:#F8FAFC;color:#9CA3AF;font-size:9px;border:1px solid #E5E7EB;padding:8px 12px">
      GMPP — Gestion de Production &amp; Planification · Document généré automatiquement · Non contractuel · ${new Date().toLocaleDateString("fr-FR")}
    </td>
  </tr>

</table>
</body>
</html>`;

  const blob = new Blob(["﻿" + html], { type: "application/vnd.ms-excel;charset=utf-8" });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href     = url;
  a.download = `livraisons_${new Date().toISOString().slice(0, 10)}.xls`;
  a.click();
  URL.revokeObjectURL(url);
}

// ── PDF — Rapport liste ───────────────────────────────────────────────────────
function exportPDF(data, filterStatut) {
  const now = new Date().toLocaleString("fr-FR");
  const filtre = filterStatut ? (STATUT_META[filterStatut]?.label ?? filterStatut) : "Toutes";
  const totalMontant = data.reduce((s, l) => s + livraisonMontant(l), 0);
  const nbLivrees = data.filter(l => l.statut === "livre").length;
  const nbExpediees = data.filter(l => l.statut === "expedie").length;
  const nbPreparees = data.filter(l => l.statut === "prepare").length;

  const BADGE = {
    prepare:  { bg: "#fef3c7", color: "#b45309", border: "#fcd34d", label: "Préparé"  },
    expedie:  { bg: "#dbeafe", color: "#1d4ed8", border: "#93c5fd", label: "Expédié"  },
    livre:    { bg: "#d1fae5", color: "#065f46", border: "#6ee7b7", label: "Livré"    },
    retourne: { bg: "#fee2e2", color: "#991b1b", border: "#fca5a5", label: "Retourné" },
  };

  const rows = data.map(l => {
    const date    = l.date_livraison ? new Date(l.date_livraison).toLocaleDateString("fr-FR") : "—";
    const montant = livraisonMontant(l);
    const b = BADGE[l.statut] ?? { bg: "#f3f4f6", color: "#374151", border: "#d1d5db", label: l.statut };
    return `
    <tr>
      <td><span class="mono amber">${l.numero ?? "—"}</span></td>
      <td><span class="mono">${l.commande?.numero ?? "—"}</span></td>
      <td>
        <strong>${l.commande?.client?.nom ?? "—"}</strong>
        ${l.commande?.client?.code ? `<br><span class="mono muted fs9">${l.commande.client.code}</span>` : ""}
      </td>
      <td class="mono center">${date}</td>
      <td>${l.transporteur || '<span class="muted">—</span>'}</td>
      <td class="mono muted">${l.numero_suivi ? `#${l.numero_suivi}` : "—"}</td>
      <td class="center">${l.lignes?.length ?? 0}</td>
      <td class="right mono"><strong>${montant.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong></td>
      <td class="center">
        <span style="display:inline-block;padding:2px 8px;border-radius:9999px;font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;background:${b.bg};color:${b.color};border:1px solid ${b.border}">${b.label}</span>
      </td>
    </tr>`;
  }).join("");

  const html = `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<title>Rapport Livraisons — GMPP</title>
<style>
  *{margin:0;padding:0;box-sizing:border-box}
  body{font-family:'Segoe UI',Arial,sans-serif;color:#111827;background:#fff;font-size:11px;line-height:1.5}
  .page-header{background:linear-gradient(135deg,#0f172a 0%,#1e293b 60%,#0f172a 100%);color:#fff;padding:28px 36px;display:flex;justify-content:space-between;align-items:flex-start}
  .brand{display:flex;flex-direction:column;gap:4px}
  .brand-name{font-size:26px;font-weight:800;letter-spacing:-0.03em;color:#fff}
  .brand-name span{color:#f59e0b}
  .brand-sub{font-size:10px;color:rgba(255,255,255,0.4);letter-spacing:0.06em;text-transform:uppercase}
  .doc-meta{text-align:right}
  .doc-meta h1{font-size:20px;font-weight:700;color:#f59e0b;letter-spacing:-0.01em}
  .doc-meta p{font-size:10px;color:rgba(255,255,255,0.45);margin-top:4px}
  .accent-bar{height:3px;background:linear-gradient(90deg,#f59e0b,#f97316,transparent)}
  .stats-row{display:flex;background:#f8fafc;border-bottom:1px solid #e2e8f0;padding:16px 36px;gap:0}
  .stat-box{flex:1;display:flex;flex-direction:column;gap:3px;padding:0 20px;border-right:1px solid #e2e8f0}
  .stat-box:first-child{padding-left:0}
  .stat-box:last-child{border-right:none}
  .stat-label{font-size:9px;text-transform:uppercase;letter-spacing:0.08em;color:#94a3b8;font-weight:600}
  .stat-value{font-size:22px;font-weight:800;color:#0f172a}
  .stat-value.amber{color:#d97706}
  .stat-value.green{color:#059669}
  .stat-value.blue{color:#2563eb}
  .stat-value.purple{color:#7c3aed}
  .content{padding:24px 36px}
  .section-title{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#475569;margin-bottom:12px;padding-bottom:6px;border-bottom:2px solid #f59e0b;display:inline-block}
  table{width:100%;border-collapse:collapse}
  thead tr{background:#0f172a;color:#fff}
  thead th{padding:10px 11px;text-align:left;font-size:9px;font-weight:600;text-transform:uppercase;letter-spacing:0.07em;white-space:nowrap;color:rgba(255,255,255,0.75)}
  thead th.right{text-align:right}
  thead th.center{text-align:center}
  tbody tr:nth-child(even){background:#f8fafc}
  tbody tr:nth-child(odd){background:#fff}
  tbody td{padding:9px 11px;border-bottom:1px solid #f1f5f9;vertical-align:middle}
  tfoot tr{background:#0f172a;color:#fff}
  tfoot td{padding:10px 11px;font-weight:700;font-size:12px}
  .mono{font-family:'Courier New',monospace}
  .amber{color:#d97706;font-weight:600}
  .green{color:#059669}
  .blue{color:#2563eb}
  .muted{color:#9ca3af}
  .fs9{font-size:9px}
  .right{text-align:right}
  .center{text-align:center}
  .footer{margin-top:24px;padding:14px 36px;border-top:1px solid #e2e8f0;display:flex;justify-content:space-between;align-items:center;background:#f8fafc}
  .footer span{font-size:9px;color:#94a3b8}
  .page-num{font-size:9px;color:#94a3b8;font-weight:600}
  @media print{
    body{-webkit-print-color-adjust:exact;print-color-adjust:exact}
    @page{margin:0;size:A4 landscape}
  }
</style>
</head>
<body>

<div class="page-header">
  <div class="brand">
    <div class="brand-name">GM<span>PP</span></div>
    <div class="brand-sub">Gestion de Production &amp; Planification</div>
  </div>
  <div class="doc-meta">
    <h1>RAPPORT DE LIVRAISONS</h1>
    <p>Généré le ${now}&nbsp;&nbsp;·&nbsp;&nbsp;Filtre&nbsp;: ${filtre}</p>
  </div>
</div>
<div class="accent-bar"></div>

<div class="stats-row">
  <div class="stat-box">
    <span class="stat-label">Total livraisons</span>
    <span class="stat-value">${data.length}</span>
  </div>
  <div class="stat-box">
    <span class="stat-label">Préparées</span>
    <span class="stat-value purple">${nbPreparees}</span>
  </div>
  <div class="stat-box">
    <span class="stat-label">En transit</span>
    <span class="stat-value blue">${nbExpediees}</span>
  </div>
  <div class="stat-box">
    <span class="stat-label">Livrées</span>
    <span class="stat-value green">${nbLivrees}</span>
  </div>
  <div class="stat-box">
    <span class="stat-label">Montant total</span>
    <span class="stat-value amber">${totalMontant.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €</span>
  </div>
</div>

<div class="content">
  <div class="section-title">Liste des livraisons</div>
  <table>
    <thead>
      <tr>
        <th>N° Livraison</th>
        <th>N° Commande</th>
        <th>Client</th>
        <th class="center">Date livraison</th>
        <th>Transporteur</th>
        <th>N° Suivi</th>
        <th class="center">Articles</th>
        <th class="right">Montant (€)</th>
        <th class="center">Statut</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
    <tfoot>
      <tr>
        <td colspan="6"></td>
        <td class="center" style="font-size:10px;color:rgba(255,255,255,0.6);font-weight:400">${data.length} livraison(s)</td>
        <td class="right">${totalMontant.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €</td>
        <td></td>
      </tr>
    </tfoot>
  </table>
</div>

<div class="footer">
  <span>GMPP — Document généré automatiquement · Non contractuel</span>
  <span class="page-num">${new Date().toLocaleDateString("fr-FR")}</span>
</div>

<script>window.onload = () => setTimeout(() => { window.print(); }, 400);<\/script>
</body>
</html>`;

  const win = window.open("", "_blank", "width=1100,height=800");
  if (!win) { alert("Veuillez autoriser les pop-ups pour générer le PDF."); return; }
  win.document.write(html);
  win.document.close();
}

// ── PDF — Bon de Livraison individuel ─────────────────────────────────────────
function exportBL(liv) {
  const date = liv.date_livraison ? new Date(liv.date_livraison).toLocaleDateString("fr-FR") : "—";
  const dateCreation = liv.createdAt ? new Date(liv.createdAt).toLocaleDateString("fr-FR") : date;
  const montant = livraisonMontant(liv);

  const BADGE = {
    prepare:  { bg: "#fef3c7", color: "#b45309", label: "Préparé"  },
    expedie:  { bg: "#dbeafe", color: "#1d4ed8", label: "Expédié"  },
    livre:    { bg: "#d1fae5", color: "#065f46", label: "Livré"    },
    retourne: { bg: "#fee2e2", color: "#991b1b", label: "Retourné" },
  };
  const b = BADGE[liv.statut] ?? { bg: "#f3f4f6", color: "#374151", label: liv.statut };

  const lignesRows = (liv.lignes ?? []).map((l, i) => {
    const prix   = l.prix_unitaire ?? 0;
    const total  = (l.quantite_livree ?? 0) * prix;
    return `<tr>
      <td class="center muted">${i + 1}</td>
      <td><span class="mono amber">${l.article?.code ?? "—"}</span></td>
      <td>${l.article?.libelle ?? "—"}</td>
      <td class="center muted">${l.article?.unite ?? "U"}</td>
      <td class="center mono">${l.quantite_livree ?? 0}</td>
      <td class="right mono">${prix > 0 ? prix.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "—"}</td>
      <td class="right mono green"><strong>${total > 0 ? total.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "—"}</strong></td>
    </tr>`;
  }).join("");

  const html = `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<title>BL ${liv.numero ?? ""}</title>
<style>
  *{margin:0;padding:0;box-sizing:border-box}
  body{font-family:'Segoe UI',Arial,sans-serif;color:#111827;background:#fff;font-size:11px;line-height:1.5;max-width:794px;margin:0 auto}
  .page-header{background:linear-gradient(135deg,#0f172a 0%,#1e293b 60%,#0f172a 100%);color:#fff;padding:24px 32px;display:flex;justify-content:space-between;align-items:flex-start}
  .brand-name{font-size:24px;font-weight:800;letter-spacing:-0.03em}
  .brand-name span{color:#f59e0b}
  .brand-sub{font-size:9px;color:rgba(255,255,255,0.4);text-transform:uppercase;letter-spacing:0.07em;margin-top:3px}
  .doc-right{text-align:right}
  .doc-type{font-size:18px;font-weight:700;color:#f59e0b}
  .doc-num{font-size:22px;font-weight:800;color:#fff;font-family:'Courier New',monospace;margin-top:2px}
  .doc-status{display:inline-block;margin-top:6px;padding:3px 12px;border-radius:9999px;font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;background:${b.bg};color:${b.color}}
  .accent-bar{height:3px;background:linear-gradient(90deg,#f59e0b,#f97316,transparent)}
  .info-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px;padding:20px 32px;border-bottom:1px solid #e2e8f0;background:#f8fafc}
  .info-box{background:#fff;border:1px solid #e2e8f0;border-radius:8px;padding:14px 16px}
  .info-box-title{font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#94a3b8;margin-bottom:8px;padding-bottom:5px;border-bottom:1px solid #f1f5f9}
  .info-row{display:flex;justify-content:space-between;gap:12px;margin-top:5px;font-size:11px}
  .info-row .label{color:#6b7280;white-space:nowrap}
  .info-row .value{font-weight:600;color:#0f172a;text-align:right}
  .info-row .value.mono{font-family:'Courier New',monospace;color:#d97706}
  .content{padding:20px 32px}
  .section-title{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#475569;margin-bottom:10px;padding-bottom:5px;border-bottom:2px solid #f59e0b;display:inline-block}
  table{width:100%;border-collapse:collapse}
  thead tr{background:#0f172a;color:#fff}
  thead th{padding:9px 10px;text-align:left;font-size:9px;font-weight:600;text-transform:uppercase;letter-spacing:0.06em;color:rgba(255,255,255,0.7)}
  thead th.right{text-align:right}
  thead th.center{text-align:center}
  tbody tr:nth-child(even){background:#f8fafc}
  tbody tr:nth-child(odd){background:#fff}
  tbody td{padding:9px 10px;border-bottom:1px solid #f1f5f9;vertical-align:middle}
  tfoot tr{background:#0f172a}
  tfoot td{padding:10px 10px;color:#fff;font-weight:700}
  .mono{font-family:'Courier New',monospace}
  .amber{color:#d97706;font-weight:600}
  .green{color:#059669}
  .muted{color:#9ca3af}
  .right{text-align:right}
  .center{text-align:center}
  .totals-row{display:flex;justify-content:flex-end;margin-top:12px}
  .totals-box{background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:12px 16px;min-width:240px}
  .totals-line{display:flex;justify-content:space-between;gap:32px;padding:4px 0;font-size:11px;border-bottom:1px solid #f1f5f9}
  .totals-line:last-child{border-bottom:none;border-top:2px solid #0f172a;margin-top:4px;padding-top:8px;font-size:13px;font-weight:700}
  .totals-line .tl{color:#6b7280}
  .totals-line .tv{font-family:'Courier New',monospace;color:#0f172a}
  .totals-line:last-child .tv{color:#d97706;font-size:14px}
  .bottom-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px;padding:16px 32px;border-top:1px solid #e2e8f0;background:#f8fafc;margin-top:16px}
  .sign-box{border:1px solid #e2e8f0;border-radius:8px;background:#fff;padding:12px 16px;min-height:80px;display:flex;flex-direction:column;gap:4px}
  .sign-title{font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:0.07em;color:#94a3b8}
  .sign-area{flex:1;border-bottom:1px dashed #e2e8f0;margin-top:8px}
  .sign-name{font-size:9px;color:#9ca3af;margin-top:4px}
  .footer{padding:12px 32px;border-top:1px solid #e2e8f0;display:flex;justify-content:space-between;align-items:center}
  .footer span{font-size:9px;color:#94a3b8}
  @media print{
    body{-webkit-print-color-adjust:exact;print-color-adjust:exact;max-width:none}
    @page{margin:0;size:A4 portrait}
  }
</style>
</head>
<body>

<div class="page-header">
  <div>
    <div class="brand-name">GM<span>PP</span></div>
    <div class="brand-sub">Gestion de Production &amp; Planification</div>
  </div>
  <div class="doc-right">
    <div class="doc-type">BON DE LIVRAISON</div>
    <div class="doc-num">${liv.numero ?? "—"}</div>
    <div class="doc-status">${b.label}</div>
  </div>
</div>
<div class="accent-bar"></div>

<div class="info-grid">
  <div class="info-box">
    <div class="info-box-title">Destinataire</div>
    <div class="info-row"><span class="label">Client</span><span class="value">${liv.commande?.client?.nom ?? "—"}</span></div>
    ${liv.commande?.client?.code ? `<div class="info-row"><span class="label">Code client</span><span class="value mono">${liv.commande.client.code}</span></div>` : ""}
    ${liv.commande?.client?.contact ? `<div class="info-row"><span class="label">Contact</span><span class="value">${liv.commande.client.contact}</span></div>` : ""}
    <div class="info-row"><span class="label">N° Commande</span><span class="value mono">${liv.commande?.numero ?? "—"}</span></div>
  </div>
  <div class="info-box">
    <div class="info-box-title">Informations livraison</div>
    <div class="info-row"><span class="label">N° BL</span><span class="value mono">${liv.numero ?? "—"}</span></div>
    <div class="info-row"><span class="label">Date livraison</span><span class="value">${date}</span></div>
    <div class="info-row"><span class="label">Date création</span><span class="value">${dateCreation}</span></div>
    ${liv.transporteur ? `<div class="info-row"><span class="label">Transporteur</span><span class="value">${liv.transporteur}</span></div>` : ""}
    ${liv.numero_suivi ? `<div class="info-row"><span class="label">N° Suivi</span><span class="value mono">${liv.numero_suivi}</span></div>` : ""}
    <div class="info-row"><span class="label">Statut</span><span class="value">${b.label}</span></div>
  </div>
</div>

<div class="content">
  <div class="section-title">Articles livrés</div>
  <table>
    <thead>
      <tr>
        <th class="center" style="width:32px">#</th>
        <th>Code article</th>
        <th>Désignation</th>
        <th class="center">Unité</th>
        <th class="center">Qté livrée</th>
        <th class="right">Prix unit. (€)</th>
        <th class="right">Montant (€)</th>
      </tr>
    </thead>
    <tbody>${lignesRows}</tbody>
  </table>

  <div class="totals-row">
    <div class="totals-box">
      <div class="totals-line">
        <span class="tl">Nombre d'articles</span>
        <span class="tv">${(liv.lignes ?? []).length}</span>
      </div>
      <div class="totals-line">
        <span class="tl">Quantité totale livrée</span>
        <span class="tv">${(liv.lignes ?? []).reduce((s, l) => s + (l.quantite_livree ?? 0), 0)}</span>
      </div>
      <div class="totals-line">
        <span class="tl">TOTAL HT</span>
        <span class="tv">${montant.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €</span>
      </div>
    </div>
  </div>
</div>

<div class="bottom-grid">
  <div class="sign-box">
    <div class="sign-title">Signature expéditeur</div>
    <div class="sign-area"></div>
    <div class="sign-name">Nom &amp; Fonction : ________________________________</div>
  </div>
  <div class="sign-box">
    <div class="sign-title">Signature réceptionnaire</div>
    <div class="sign-area"></div>
    <div class="sign-name">Nom &amp; Cachet client : ________________________________</div>
  </div>
</div>

<div class="footer">
  <span>GMPP — Bon de Livraison ${liv.numero ?? ""} · Document officiel</span>
  <span>Généré le ${new Date().toLocaleString("fr-FR")}</span>
</div>

<script>window.onload = () => setTimeout(() => { window.print(); }, 400);<\/script>
</body>
</html>`;

  const win = window.open("", "_blank", "width=860,height=900");
  if (!win) { alert("Veuillez autoriser les pop-ups pour générer le PDF."); return; }
  win.document.write(html);
  win.document.close();
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function Livraisons() {
  const axiosPrivate = useAxiosPrivate();

  const [livraisons, setLivraisons]     = useState([]);
  const [commandes, setCommandes]       = useState([]);
  const [loading, setLoading]           = useState(true);
  const [filterStatut, setFilterStatut] = useState("");
  const [expanded, setExpanded]         = useState(null);

  const [modal, setModal]               = useState(false);
  const [selCmd, setSelCmd]             = useState(null);
  const [lignesLiv, setLignesLiv]       = useState([]);
  const [transporteur, setTransporteur] = useState("");
  const [numeroSuivi, setNumeroSuivi]   = useState("");
  const [loadingCmd, setLoadingCmd]     = useState(false);
  const [saving, setSaving]             = useState(false);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [livRes, cmdRes] = await Promise.all([
        axiosPrivate.get("/api/livraisons"),
        axiosPrivate.get("/api/commandes"),
      ]);
      const allCmds = cmdRes.data.data ?? [];

      // Build price lookup: cmdId → { lineId → prix_unitaire }
      const cmdPriceMap = {};
      allCmds.forEach(c => {
        if (c.lignes?.length) {
          cmdPriceMap[c._id] = {};
          c.lignes.forEach(l => { cmdPriceMap[c._id][l._id] = l.prix_unitaire ?? 0; });
        }
      });

      // Augment each livraison with a computed montant_total
      const livs = (livRes.data.data ?? []).map(liv => {
        if (Number(liv.montant_total) > 0) return liv;
        // Try prices stored on livraison lines (new livraisons)
        const fromLines = (liv.lignes ?? []).reduce(
          (s, l) => s + (l.quantite_livree ?? 0) * (l.prix_unitaire ?? 0), 0
        );
        if (fromLines > 0) return { ...liv, montant_total: fromLines };
        // Cross-reference with commande lines (old livraisons without prix_unitaire)
        const cmdId   = liv.commande?._id ?? liv.commande;
        const lineMap = cmdPriceMap[cmdId];
        if (lineMap) {
          const fromCmd = (liv.lignes ?? []).reduce(
            (s, l) => s + (l.quantite_livree ?? 0) * (lineMap[l.ligne_commande_id] ?? 0), 0
          );
          if (fromCmd > 0) return { ...liv, montant_total: fromCmd };
        }
        return liv;
      });

      setLivraisons(livs);
      setCommandes(allCmds.filter(c => ["confirmee", "en_cours"].includes(c.statut)));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  const onCommandeChange = async (cmdId) => {
    if (!cmdId) { setSelCmd(null); setLignesLiv([]); return; }
    setLoadingCmd(true);
    try {
      const res = await axiosPrivate.get(`/api/commandes/${cmdId}`);
      const full = res.data.data ?? res.data;
      setSelCmd(full);
      const lines = (full.lignes ?? [])
        .filter(l => !["livre", "annule"].includes(l.statut_ligne))
        .map(l => ({
          ligne_commande_id: l._id,
          article:           l.article?._id ?? l.article,
          article_code:      l.article?.code    ?? "—",
          article_libelle:   l.article?.libelle ?? "—",
          article_unite:     l.article?.unite   ?? "",
          prix_unitaire:     l.prix_unitaire    ?? 0,
          quantite_cmd:      l.quantite,
          quantite_deja_livree: l.quantite_livree ?? 0,
          max:               l.quantite - (l.quantite_livree ?? 0),
          quantite_livree:   l.quantite - (l.quantite_livree ?? 0),
        }));
      setLignesLiv(lines);
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    } finally {
      setLoadingCmd(false);
    }
  };

  const setQty = (i, v) =>
    setLignesLiv(prev =>
      prev.map((l, j) => j === i ? { ...l, quantite_livree: Math.min(l.max, Math.max(0, Number(v))) } : l)
    );

  const submit = async () => {
    if (!selCmd) return alert("Sélectionnez une commande.");
    const valides = lignesLiv.filter(l => l.quantite_livree > 0);
    if (!valides.length) return alert("Aucune quantité à livrer.");
    setSaving(true);
    try {
      await axiosPrivate.post("/api/livraisons", {
        commande: selCmd._id,
        lignes: valides.map(l => ({
          ligne_commande_id: l.ligne_commande_id,
          article:           l.article,
          quantite_livree:   l.quantite_livree,
          prix_unitaire:     l.prix_unitaire,
        })),
        transporteur,
        numero_suivi: numeroSuivi,
      });
      closeModal();
      fetchAll();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    } finally {
      setSaving(false);
    }
  };

  const updateStatut = async (id, statut) => {
    try {
      await axiosPrivate.patch(`/api/livraisons/${id}/statut`, { statut });
      setLivraisons(prev => prev.map(l => l._id === id ? { ...l, statut } : l));
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  const closeModal = () => {
    setModal(false);
    setSelCmd(null);
    setLignesLiv([]);
    setTransporteur("");
    setNumeroSuivi("");
  };

  const totalModal = lignesLiv.reduce((s, l) => s + l.quantite_livree * l.prix_unitaire, 0);
  const hasQty     = lignesLiv.some(l => l.quantite_livree > 0);
  const filtered   = livraisons.filter(l => !filterStatut || l.statut === filterStatut);

  const stats = {
    total:   livraisons.length,
    prepare: livraisons.filter(l => l.statut === "prepare").length,
    expedie: livraisons.filter(l => l.statut === "expedie").length,
    livre:   livraisons.filter(l => l.statut === "livre").length,
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Livraisons clients"
        subtitle="Expédition des commandes — sortie stock et enregistrement comptable automatiques"
        action={
          <div className="flex items-center gap-2 flex-wrap">
            <Btn variant="secondary" size="sm" onClick={() => exportXLS(filtered, filterStatut)}>
              ↓ Excel
            </Btn>
            <Btn variant="secondary" size="sm" onClick={() => exportPDF(filtered, filterStatut)}>
              ↓ PDF
            </Btn>
            <Btn onClick={() => setModal(true)}>+ Nouvelle livraison</Btn>
          </div>
        }
      />

      {/* ── Stats ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Total",     value: stats.total,   color: "text-zinc-200"   },
          { label: "Préparées", value: stats.prepare,  color: "text-amber-400"  },
          { label: "Expédiées", value: stats.expedie,  color: "text-blue-400"   },
          { label: "Livrées",   value: stats.livre,    color: "text-emerald-400"},
        ].map(s => (
          <Card key={s.label} className="p-4">
            <p className="text-xs text-zinc-500 uppercase tracking-wider">{s.label}</p>
            <p className={`text-3xl font-bold mt-1 ${s.color}`}>{s.value}</p>
          </Card>
        ))}
      </div>

      {/* ── Filter tabs ── */}
      <div className="flex flex-wrap gap-1">
        {[["", "Toutes"], ["prepare", "Préparées"], ["expedie", "Expédiées"], ["livre", "Livrées"], ["retourne", "Retournées"]].map(([v, lbl]) => (
          <button
            key={v}
            onClick={() => setFilterStatut(v)}
            className={`px-3 py-1.5 text-xs rounded-full border transition-colors ${
              filterStatut === v
                ? "bg-amber-500/20 border-amber-500/50 text-amber-400"
                : "border-zinc-700 text-zinc-500 hover:border-zinc-500 hover:text-zinc-300"
            }`}
          >
            {lbl}
          </button>
        ))}
        {filtered.length > 0 && (
          <span className="ml-auto text-xs text-zinc-600 self-center">
            {filtered.length} livraison{filtered.length > 1 ? "s" : ""} · {filtered.reduce((s, l) => s + livraisonMontant(l), 0).toLocaleString("fr-FR", { style: "currency", currency: "EUR" })}
          </span>
        )}
      </div>

      {/* ── Table ── */}
      <Card>
        {loading ? <Spinner /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-max">
              <thead>
                <tr className="border-b border-zinc-800">
                  {["", "N° Livraison", "Commande", "Client", "Date", "Lignes", "Transporteur", "Statut", "Actions"].map(h => (
                    <th key={h} className="text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider px-4 py-3 whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(liv => (
                  <>
                    <tr
                      key={liv._id}
                      className="border-b border-zinc-800/50 hover:bg-zinc-800/20 transition-colors cursor-pointer"
                      onClick={() => setExpanded(expanded === liv._id ? null : liv._id)}
                    >
                      <td className="px-3 py-3 text-zinc-600 text-xs select-none">
                        {expanded === liv._id ? "▼" : "▶"}
                      </td>
                      <td className="px-4 py-3 font-mono text-amber-400 text-xs font-semibold">
                        {liv.numero}
                      </td>
                      <td className="px-4 py-3 font-mono text-zinc-300 text-xs">
                        {liv.commande?.numero ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-zinc-300">
                        {liv.commande?.client?.nom ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-zinc-400 text-xs whitespace-nowrap">
                        {new Date(liv.date_livraison).toLocaleDateString("fr-FR")}
                      </td>
                      <td className="px-4 py-3 text-zinc-400 text-xs">
                        {liv.lignes?.length ?? 0} article(s)
                      </td>
                      <td className="px-4 py-3 text-zinc-400 text-xs">
                        {liv.transporteur || <span className="text-zinc-600">—</span>}
                        {liv.numero_suivi && (
                          <span className="ml-2 text-zinc-600 font-mono text-xs">#{liv.numero_suivi}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <StatutBadge statut={liv.statut} />
                      </td>
                      <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
                        <div className="flex gap-1 flex-wrap">
                          <Btn variant="ghost" size="xs" onClick={() => exportBL(liv)} title="Télécharger le Bon de Livraison">
                            BL
                          </Btn>
                          {liv.statut === "prepare" && (
                            <Btn variant="secondary" size="xs" onClick={() => updateStatut(liv._id, "expedie")}>
                              Expédier
                            </Btn>
                          )}
                          {liv.statut === "expedie" && (
                            <Btn variant="secondary" size="xs" onClick={() => updateStatut(liv._id, "livre")}>
                              Confirmer
                            </Btn>
                          )}
                          {liv.statut === "livre" && (
                            <span className="text-xs text-emerald-400 font-medium">✓ Terminé</span>
                          )}
                        </div>
                      </td>
                    </tr>

                    {expanded === liv._id && (
                      <tr key={`${liv._id}-detail`} className="bg-zinc-900/40 border-b border-zinc-800/50">
                        <td colSpan={9} className="px-8 py-3">
                          <LignesDetail lignes={liv.lignes} />
                        </td>
                      </tr>
                    )}
                  </>
                ))}

                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={9} className="px-4 py-10 text-center text-zinc-600">
                      {filterStatut ? "Aucune livraison avec ce statut." : "Aucune livraison enregistrée."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* ── Create Modal ── */}
      <Modal open={modal} title="Nouvelle livraison" onClose={closeModal}>
        <div className="space-y-5">
          <div>
            <label className="block text-xs text-zinc-500 font-medium uppercase tracking-wide mb-1.5">
              Commande à livrer *
            </label>
            <Select value={selCmd?._id ?? ""} onChange={e => onCommandeChange(e.target.value)}>
              <option value="">-- Sélectionner une commande --</option>
              {commandes.map(c => (
                <option key={c._id} value={c._id}>
                  {c.numero} — {c.client?.nom} ({STATUT_META[c.statut]?.label ?? c.statut})
                </option>
              ))}
            </Select>
            {commandes.length === 0 && (
              <p className="text-xs text-zinc-600 mt-1">
                Aucune commande confirmée ou en cours disponible.
              </p>
            )}
          </div>

          {loadingCmd && <Spinner />}

          {!loadingCmd && selCmd && lignesLiv.length > 0 && (
            <div>
              <p className="text-xs text-zinc-500 font-medium uppercase tracking-wide mb-2">
                Lignes — ajustez les quantités à livrer
              </p>
              <div className="border border-zinc-700/60 rounded-md overflow-hidden">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-zinc-800/70 border-b border-zinc-700">
                      <th className="text-left px-3 py-2 text-zinc-500 font-medium">Article</th>
                      <th className="text-center px-3 py-2 text-zinc-500 font-medium">Commandé</th>
                      <th className="text-center px-3 py-2 text-zinc-500 font-medium">Déjà livré</th>
                      <th className="text-center px-3 py-2 text-zinc-500 font-medium">Prix unit.</th>
                      <th className="text-center px-3 py-2 text-zinc-500 font-medium">À livrer</th>
                      <th className="text-right px-3 py-2 text-zinc-500 font-medium">Montant</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lignesLiv.map((l, i) => (
                      <tr key={l.ligne_commande_id} className={`border-t border-zinc-800/40 ${l.quantite_livree > 0 ? "bg-emerald-400/5" : ""}`}>
                        <td className="px-3 py-2">
                          <div className="font-mono text-amber-400 font-semibold">{l.article_code}</div>
                          <div className="text-zinc-500 mt-0.5">{l.article_libelle}</div>
                        </td>
                        <td className="px-3 py-2 text-center font-mono text-zinc-300">
                          {l.quantite_cmd} {l.article_unite}
                        </td>
                        <td className="px-3 py-2 text-center font-mono text-zinc-500">
                          {l.quantite_deja_livree}
                        </td>
                        <td className="px-3 py-2 text-center font-mono text-zinc-400">
                          {fmt.euro(l.prix_unitaire)}
                        </td>
                        <td className="px-3 py-2 text-center">
                          <input
                            type="number"
                            min={0}
                            max={l.max}
                            value={l.quantite_livree}
                            onChange={e => setQty(i, e.target.value)}
                            className="w-20 bg-zinc-800 border border-zinc-600 text-zinc-100 rounded px-2 py-1 text-xs text-center focus:outline-none focus:border-amber-500 transition-colors"
                          />
                          <span className="text-zinc-600 ml-1 text-xs">/ {l.max}</span>
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-emerald-400 font-semibold">
                          {fmt.euro(l.quantite_livree * l.prix_unitaire)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-zinc-700 bg-zinc-800/40">
                      <td colSpan={5} className="px-3 py-2 text-xs text-zinc-500 text-right font-medium uppercase tracking-wide">
                        Total livraison
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-emerald-400 font-bold text-sm">
                        {fmt.euro(totalModal)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              <div className="mt-2 flex items-start gap-2 text-xs text-zinc-500 bg-zinc-800/40 border border-zinc-700/40 rounded px-3 py-2">
                <span className="text-blue-400 mt-0.5">ℹ</span>
                <span>
                  À la création, le stock PF sera débité automatiquement et une écriture comptable
                  de type <span className="text-emerald-400 font-medium">Vente (7001 / 4111)</span> sera enregistrée.
                </span>
              </div>
            </div>
          )}

          {!loadingCmd && selCmd && lignesLiv.length === 0 && (
            <div className="text-xs text-amber-500 bg-amber-500/10 border border-amber-500/20 rounded px-3 py-2">
              Toutes les lignes de cette commande ont déjà été livrées intégralement.
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Transporteur"
              value={transporteur}
              onChange={e => setTransporteur(e.target.value)}
              placeholder="Ex: DHL, FedEx…"
            />
            <Input
              label="N° de suivi"
              value={numeroSuivi}
              onChange={e => setNumeroSuivi(e.target.value)}
              placeholder="Ex: 1Z999AA10123456784"
            />
          </div>
        </div>

        <div className="flex gap-2 mt-5">
          <Btn onClick={submit} disabled={saving || !selCmd || !hasQty}>
            {saving ? "Enregistrement…" : "Créer la livraison"}
          </Btn>
          <Btn variant="secondary" onClick={closeModal}>Annuler</Btn>
        </div>
      </Modal>
    </div>
  );
}
