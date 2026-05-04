import { v4 as uuidv4 } from 'uuid';
import mongoose from 'mongoose';
import { CBNResultat, CBNRun } from '../models/CBN.js';
import { Stock } from '../models/Stock.js';
import Article from '../models/Article.js';
import Nomenclature from '../models/Nomenclature.js';
import PDP from '../models/PDP.js';
import OrdreFabrication from '../models/OrdreFabrication.js';
import OrdreAchat from '../models/OrdreAchat.js';

// ─── Helper: get ISO week number ───────────────────────────────────────────
const getWeekNumber = (date) => {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
};

// ─── Helper: date of monday for a given week/year ──────────────────────────
const mondayOfWeek = (year, week) => {
  const jan4 = new Date(year, 0, 4);
  const dayOfWeek = jan4.getDay() || 7;
  const monday = new Date(jan4);
  monday.setDate(jan4.getDate() - dayOfWeek + 1 + (week - 1) * 7);
  return monday;
};

// ─── Helper: explode nomenclature recursively ──────────────────────────────
const exploserNomenclature = async (articleId, quantite, niveau = 0, visited = new Set()) => {
  if (visited.has(articleId.toString())) return []; // circular BOM guard
  visited.add(articleId.toString());

  const nom = await Nomenclature.findOne({ article_parent: articleId }).lean();
  if (!nom || !nom.composants.length) return [];

  const besoins = [];
  for (const composant of nom.composants) {
    const qteBesoin = quantite * composant.quantite * (1 + composant.taux_rebut / 100);
    besoins.push({ article: composant.article, quantite: qteBesoin, niveau: niveau + 1 });
    // recurse
    const sousBesoins = await exploserNomenclature(composant.article, qteBesoin, niveau + 1, visited);
    besoins.push(...sousBesoins);
  }
  return besoins;
};

// ─── POST /api/cbn/lancer ─────────────────────────────────────────────────
export const lancerCBN = async (req, res) => {
  const run_id = uuidv4();
  const debut = Date.now();

  const cbnRun = new CBNRun({ run_id, lance_par: req.userId, statut: 'en_cours' });
  await cbnRun.save();

  // Respond immediately — CBN runs async
  res.status(202).json({ success: true, run_id, message: 'Calcul CBN démarré' });

  // ── Async calculation ───────────────────────────────────────────────────
  try {
    const { annee, horizon_semaines = 12 } = req.body;
    const anneeCalc = annee || new Date().getFullYear();
    const semaineCourante = getWeekNumber(new Date());

    // 1. Get all active PF articles needing MRP
    // SF articles are sub-components of PFs — their consumption is handled by the PF BOM explosion,
    // not by standalone OFs from CBN.
    const articles = await Article.find({ actif: true, type: 'PF' }).lean();

    // 2. Purge all CBN-proposed OFs still in 'planifie' before regenerating
    // (regenerative MRP: each run starts fresh so accumulated test data doesn't create phantom OFs)
    const deletedOFs = await OrdreFabrication.deleteMany({
      article: { $in: articles.map(a => a._id) },
      statut: 'planifie',
      origine: 'CBN',
    });
    if (deletedOFs.deletedCount > 0) {
      console.log(`[CBN] Purge: ${deletedOFs.deletedCount} OF(s) planifié(s) CBN supprimé(s) avant recalcul`);
    }

    let ofGeneres = 0;
    let oaGeneres = 0;

    for (const article of articles) {
      const pdp = await PDP.findOne({ article: article._id, annee: anneeCalc }).lean();
      if (!pdp) continue;

      const semainesResultats = [];
      let stockCourant = (await Stock.findOne({ article: article._id }).lean())?.quantite_disponible ?? 0;

      // Get in-flight OFs (lance/en_cours only — planifie CBN ones were just purged)
      const ofExistants = await OrdreFabrication.find({
        article: article._id,
        statut: { $in: ['lance', 'en_cours'] },
      }).lean();
      const oaExistants = await OrdreAchat.find({
        article: article._id,
        statut: { $in: ['propose', 'confirme', 'en_cours'] },
      }).lean();

      // Track OFs created during this run so their quantities are counted in subsequent weeks
      const pendingOFs = [];

      for (let s = semaineCourante; s < semaineCourante + horizon_semaines; s++) {
        const semaineActuelle = ((s - 1) % 52) + 1;
        const anneeActuelle = anneeCalc + Math.floor((s - 1) / 52);

        const pdpSemaine = pdp.semaines.find(
          (ps) => ps.semaine === semaineActuelle && ps.annee === anneeActuelle
        );
        const besoinBrut = pdpSemaine?.besoin_brut ?? 0;

        // Receipts expected this week (existing OFs + OFs created earlier in this run)
        const entreesOf = [...ofExistants, ...pendingOFs]
          .filter((of) => {
            const w = getWeekNumber(new Date(of.date_fin_prevue));
            return w === semaineActuelle;
          })
          .reduce((sum, of) => sum + (of.quantite_lancee - (of.quantite_realisee || 0)), 0);

        const entreesOa = oaExistants
          .filter((oa) => {
            const w = getWeekNumber(new Date(oa.date_livraison_prevue));
            return w === semaineActuelle;
          })
          .reduce((sum, oa) => sum + (oa.quantite_commandee - oa.quantite_recue), 0);

        stockCourant += entreesOf + entreesOa;

        const ss = article.stock_securite || 0;
        // Order enough to cover demand AND keep safety stock intact after delivery
        const besoinNet = Math.max(0, besoinBrut + ss - stockCourant);
        // Consume demand from stock (can temporarily go below SS — the OF/OA will replenish)
        stockCourant = Math.max(0, stockCourant - besoinBrut);

        let typeOrdre = 'aucun';
        let quantiteProposee = 0;
        let dateLancement = null;

        if (besoinNet > 0 && !(pdpSemaine?.ferme)) {
          // Round up to lot_minimum
          quantiteProposee = Math.ceil(besoinNet / (article.lot_minimum || 1)) * (article.lot_minimum || 1);
          const dateFinPrevue = mondayOfWeek(anneeActuelle, semaineActuelle);

          if (article.type === 'PF') {
            typeOrdre = 'OF';
            dateLancement = new Date(dateFinPrevue);
            dateLancement.setDate(dateLancement.getDate() - article.delai_approvisionnement);

            const newOF = new OrdreFabrication({
              article: article._id,
              quantite_lancee: quantiteProposee,
              date_lancement: dateLancement,
              date_fin_prevue: dateFinPrevue,
              statut: 'planifie',
              origine: 'CBN',
              cbn_run_id: run_id,
            });
            await newOF.save();
            ofGeneres++;
          } else {
            typeOrdre = 'OA';
            dateLancement = new Date(dateFinPrevue);
            dateLancement.setDate(dateLancement.getDate() - article.delai_approvisionnement);

            const newOA = new OrdreAchat({
              article: article._id,
              fournisseur: { nom: article.fournisseur_principal || 'À définir' },
              quantite_commandee: quantiteProposee,
              date_commande: dateLancement,
              date_livraison_prevue: dateFinPrevue,
              statut: 'propose',
              origine: 'CBN',
              cbn_run_id: run_id,
            });
            await newOA.save();
            oaGeneres++;
          }

          // The planned order arrives this week — add to current stock projection
          // so subsequent weeks carry forward the correct ending stock
          stockCourant += quantiteProposee;
          pendingOFs.push({ date_fin_prevue: dateFinPrevue, quantite_lancee: quantiteProposee, quantite_realisee: 0 });
        }

        semainesResultats.push({
          annee: anneeActuelle,
          semaine: semaineActuelle,
          besoin_brut: besoinBrut,
          stock_disponible_debut: stockCourant + besoinNet,
          besoin_net: besoinNet,
          quantite_lancee: entreesOf + entreesOa,
          solde: stockCourant,
          type_ordre: typeOrdre,
          quantite_proposee: quantiteProposee,
          date_lancement_prev: dateLancement,
        });
      }

      // Save CBN results for this article
      await CBNResultat.findOneAndUpdate(
        { run_id, article: article._id },
        { run_id, article: article._id, semaines: semainesResultats },
        { upsert: true, new: true }
      );
    }

    // Update run summary
    await CBNRun.findOneAndUpdate(
      { run_id },
      {
        statut: 'termine',
        articles_traites: articles.length,
        of_generes: ofGeneres,
        oa_generes: oaGeneres,
        duree_ms: Date.now() - debut,
      }
    );
  } catch (err) {
    await CBNRun.findOneAndUpdate(
      { run_id },
      { statut: 'erreur', erreur_message: err.message, duree_ms: Date.now() - debut }
    );
    console.error('CBN error:', err);
  }
};

// GET /api/cbn/runs
export const getRuns = async (req, res) => {
  try {
    const runs = await CBNRun.find().sort({ createdAt: -1 }).limit(20);
    res.json({ success: true, data: runs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/cbn/resultats/:run_id
export const getResultats = async (req, res) => {
  try {
    const resultats = await CBNResultat.find({ run_id: req.params.run_id })
      .populate('article', 'code libelle type unite');
    res.json({ success: true, data: resultats });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/cbn/propositions  — OF+OA still "propose"/"planifie" from CBN
export const getPropositions = async (req, res) => {
  try {
    const [ofs, oas] = await Promise.all([
      OrdreFabrication.find({ statut: 'planifie', origine: 'CBN' })
        .populate('article', 'code libelle unite'),
      OrdreAchat.find({ statut: 'propose', origine: 'CBN' })
        .populate('article', 'code libelle unite'),
    ]);
    res.json({ success: true, data: { ordres_fabrication: ofs, ordres_achat: oas } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};