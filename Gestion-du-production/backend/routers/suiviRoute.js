import express from 'express';
import { SuiviFabrication } from '../models/SuiviReception.js';
import OrdreFabrication from '../models/OrdreFabrication.js';
import { Stock, MouvementStock } from '../models/Stock.js';
import { exploserBOM } from '../services/mrpServices.js';

const router = express.Router();

// GET /api/suivi?of=xxx
router.get('/', async (req, res) => {
  try {
    const filtre = {};
    if (req.query.of) filtre.of = req.query.of;
    const suivis = await SuiviFabrication.find(filtre)
      .populate({ path: 'of', select: 'numero statut quantite_lancee quantite_realisee', populate: { path: 'article', select: 'code libelle' } })
      .sort({ date_saisie: -1 });
    res.json({ success: true, data: suivis });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/suivi  — saisie d'avancement produit fini
router.post('/', async (req, res) => {
  try {
    const { of: ofId, quantite_realisee, quantite_rebut, observations } = req.body;

    const suivi = new SuiviFabrication({
      of: ofId,
      operateur: req.userId,
      quantite_realisee,
      quantite_rebut: quantite_rebut || 0,
      observations,
      cree_par: req.userId,
    });
    await suivi.save();

    // Update OF quantite_realisee
    const of_ = await OrdreFabrication.findById(ofId);
    if (of_) {
      of_.quantite_realisee = Math.min(
        (of_.quantite_realisee || 0) + quantite_realisee,
        of_.quantite_lancee
      );
      if (of_.quantite_realisee >= of_.quantite_lancee) {
        of_.statut = 'termine';
        of_.date_fin_reelle = new Date();
      } else {
        of_.statut = 'en_cours';
      }
      await of_.save();

      // Adjust stock for the finished product (net of rebut)
      const qteNette = quantite_realisee - (quantite_rebut || 0);
      if (qteNette > 0) {
        const articleId = of_.article;

        // Upsert stock entry
        let stock = await Stock.findOne({ article: articleId });
        const avant = stock ? stock.quantite_disponible : 0;

        if (stock) {
          stock.quantite_disponible += qteNette;
          stock.date_derniere_maj = new Date();
          await stock.save();
        } else {
          stock = await Stock.create({
            article: articleId,
            quantite_disponible: qteNette,
            date_derniere_maj: new Date(),
          });
        }

        // Trace mouvement
        await MouvementStock.create({
          article: articleId,
          type: 'entree',
          source: 'OF',
          source_ref: of_.numero,
          quantite: qteNette,
          quantite_avant: avant,
          quantite_apres: avant + qteNette,
          cree_par: req.userId,
          notes: `Production OF ${of_.numero}`,
        });
      }

      // Consume raw materials — recursive BOM explosion (same logic as MRP)
      // exploserBOM traverses SF articles to reach their MP children
      const mpLeaves = await exploserBOM(of_.article, quantite_realisee);

      if (mpLeaves.length === 0) {
        console.warn(`[SuiviFab] Aucun composant MP trouvé pour OF ${of_.numero} — vérifiez la Nomenclature.`);
      } else {
        console.log(`[SuiviFab] OF ${of_.numero} — ${mpLeaves.length} MP à consommer:`);
      }

      for (const { article, quantite } of mpLeaves) {
        console.log(`  → ${article.code}: ${quantite.toFixed(4)} ${article.unite}`);

        let stockComp = await Stock.findOne({ article: article._id });
        const avantComp = stockComp ? stockComp.quantite_disponible : 0;

        if (stockComp) {
          stockComp.quantite_disponible -= quantite;
          stockComp.date_derniere_maj = new Date();
          await stockComp.save();
        } else {
          stockComp = await Stock.create({
            article: article._id,
            quantite_disponible: -quantite,
            date_derniere_maj: new Date(),
          });
        }

        await MouvementStock.create({
          article: article._id,
          type: 'sortie',
          source: 'OF',
          source_ref: of_.numero,
          quantite: quantite,
          quantite_avant: avantComp,
          quantite_apres: avantComp - quantite,
          cree_par: req.userId,
          notes: `Consommation OF ${of_.numero} — fabrication ${quantite_realisee} u.`,
        });
      }
    }

    res.status(201).json({ success: true, data: suivi });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

export default router;