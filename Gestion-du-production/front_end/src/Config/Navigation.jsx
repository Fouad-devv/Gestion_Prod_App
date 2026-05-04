import React from "react";

// Pages
import Dashboard from "../pages/Dashboard/Dashboard";
import Articles from "../pages/Article/Articles";
import Nomenclatures from "../pages/Nomenclature/Nomenclature";
import Ressources from "../pages/Ressources/Ressources";
import Gammes from "../pages/Gamme/Gamme";
import PIC from "../pages/PIC/PIC";
import PDP from "../pages/PDP/PDP";
import CBN from "../pages/CBN/CBN";
import OrdresFabrication from "../pages/Ordre-fab/OFS";
import OrdresAchat from "../pages/Ordre-ach/OrdreAch";
import SuiviFabrication from "../pages/suiviFab/SuiviFab";
import Commandes from "../pages/Commandes/Commande";
import Receptions from "../pages/Reception/Reception";
import Livraisons from "../pages/Livraisons/Livraisons";
import Stocks from "../pages/Stock/Stock";
import Reporting from "../pages/Reporting/Reporting";
import Comptabilite from "../pages/COMPTABILITE/Comptabilite";
import Users from "../pages/Users/Users";

// ─── SIDEBAR CONFIG ───────────────────────────────────────────────────────────
export const NAV_SECTIONS = [
  {
    title: "Vue générale",
    items: [
      { id: "dashboard", label: "Dashboard", icon: "dashboard" },
    ],
  },
  {
    title: "Données de base",
    items: [
      { id: "articles", label: "Articles", icon: "articles" },
      { id: "nomenclatures", label: "Nomenclatures", icon: "bom" },
      { id: "ressources", label: "Ressources", icon: "ressources" },
      { id: "gammes", label: "Gammes", icon: "gammes" },
    ],
  },
  {
    title: "Planification",
    items: [
      { id: "pic", label: "PIC", icon: "pic" },
      { id: "pdp", label: "PDP", icon: "pdp" },
      { id: "cbn", label: "CBN / MRP", icon: "cbn" },
    ],
  },
  {
    title: "Exécution",
    items: [
      { id: "of", label: "Ordres de Fabrication", icon: "of" },
      { id: "oa", label: "Ordres d'Achat", icon: "oa" },
      { id: "suivi", label: "Suivi Fabrication", icon: "suivi" },
      { id: "commandes",  label: "Commandes",  icon: "commandes" },
      { id: "receptions", label: "Réceptions", icon: "reception" },
      { id: "livraisons", label: "Livraisons", icon: "livraison" },
    ],
  },
  {
    title: "Analyse",
    items: [
      { id: "stocks", label: "Stocks", icon: "stock" },
      { id: "reporting", label: "Reporting", icon: "reporting" },
      { id: "comptabilite", label: "Comptabilité", icon: "comptabilite" },
    ],
  },
  {
    title: "Administration",
    adminOnly: true,
    items: [
      { id: "users", label: "Utilisateurs", icon: "users", adminOnly: true },
    ],
  },
];

// ─── PAGE MAPPING ─────────────────────────────────────────────────────────────
export const PAGES = {
  dashboard:    <Dashboard />,
  articles:     <Articles />,
  nomenclatures:<Nomenclatures />,
  ressources:   <Ressources />,
  gammes:       <Gammes />,
  pic:          <PIC />,
  pdp:          <PDP />,
  cbn:          <CBN />,
  of:           <OrdresFabrication />,
  oa:           <OrdresAchat />,
  suivi:        <SuiviFabrication />,
  commandes:    <Commandes />,
  receptions:   <Receptions />,
  livraisons:   <Livraisons />,
  stocks:       <Stocks />,
  reporting:    <Reporting />,
  comptabilite: <Comptabilite />,
  users:        <Users />,
};