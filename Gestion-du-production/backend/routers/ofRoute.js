import express from 'express';
import OrdreFabrication from '../models/OrdreFabrication.js';
import OrdreAchat from '../models/OrdreAchat.js';
import Gamme from '../models/Gamme.js';
import { crudController } from '../controllers/crudController.js';

const router = express.Router();
const ctrl = crudController(OrdreFabrication, [
  { path: 'article', select: 'code libelle unite' },
  { path: 'operations.ressource', select: 'code libelle' },
]);

// GET /api/of?statut=lance&article=xxx
router.get('/', async (req, res) => {
  try {
    const filtre = {};
    if (req.query.statut)  filtre.statut  = req.query.statut;
    if (req.query.article) filtre.article = req.query.article;
    const ofs = await OrdreFabrication.find(filtre)
      .populate('article', 'code libelle unite')
      .populate('operations.ressource', 'code libelle')
      .sort({ date_lancement: 1 });
    res.json({ success: true, data: ofs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/:id', ctrl.getOne);

// POST /api/of — crée l'OF et copie les opérations depuis la gamme de l'article
router.post('/', async (req, res) => {
  try {
    const { article, quantite_lancee, date_lancement, date_fin_prevue, priorite, observations, origine, commande_ref, cree_par } = req.body;

    // Load gamme for this article (if exists)
    const gamme = await Gamme.findOne({ article, actif: true }).lean();
    const operations = (gamme?.operations ?? []).map(op => ({
      ordre:            op.ordre,
      libelle:          op.libelle,
      ressource:        op.ressource,
      temps_prevu:      (op.temps_preparation || 0) + (op.temps_unitaire || 0) * (quantite_lancee || 1),
      statut:           'attente',
    }));

    const of_ = new OrdreFabrication({
      article,
      quantite_lancee,
      date_lancement,
      date_fin_prevue,
      priorite,
      observations,
      origine,
      commande_ref,
      cree_par,
      operations,
    });
    await of_.save();
    res.status(201).json({ success: true, data: of_ });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.put('/:id', ctrl.update);

// PATCH /api/of/:id/sync-gamme — injecte les opérations depuis la gamme (OF sans opérations)
router.patch('/:id/sync-gamme', async (req, res) => {
  try {
    const of_ = await OrdreFabrication.findById(req.params.id);
    if (!of_) return res.status(404).json({ success: false, message: 'OF non trouvé' });

    const gamme = await Gamme.findOne({ article: of_.article, actif: true }).lean();
    if (!gamme?.operations?.length)
      return res.status(404).json({ success: false, message: 'Aucune gamme active trouvée pour cet article' });

    of_.operations = gamme.operations.map(op => ({
      ordre:       op.ordre,
      libelle:     op.libelle,
      ressource:   op.ressource,
      temps_prevu: (op.temps_preparation || 0) + (op.temps_unitaire || 0) * of_.quantite_lancee,
      statut:      'attente',
    }));
    await of_.save();
    res.json({ success: true, data: of_ });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// PATCH /api/of/:id/lancer — passe statut planifie → lance
router.patch('/:id/lancer', async (req, res) => {
  try {
    const of_ = await OrdreFabrication.findByIdAndUpdate(
      req.params.id,
      { statut: 'lance' },
      { new: true }
    ).populate('article', 'code libelle');
    res.json({ success: true, data: of_ });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// PATCH /api/of/:id/terminer
router.patch('/:id/terminer', async (req, res) => {
  try {
    const of_ = await OrdreFabrication.findByIdAndUpdate(
      req.params.id,
      { statut: 'termine', date_fin_reelle: new Date() },
      { new: true }
    );
    res.json({ success: true, data: of_ });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// PATCH /api/of/:id/annuler — annule l'OF et supprime les OAs liés
router.patch('/:id/annuler', async (req, res) => {
  try {
    const of_ = await OrdreFabrication.findByIdAndUpdate(
      req.params.id,
      { statut: 'annule' },
      { new: true }
    );
    if (!of_) return res.status(404).json({ success: false, message: 'OF non trouvé' });
    // Supprimer tous les OAs liés à cet OF
    await OrdreAchat.deleteMany({ of_ref: req.params.id });
    res.json({ success: true, data: of_ });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// PATCH /api/of/:id/avancement — update quantite_realisee
router.patch('/:id/avancement', async (req, res) => {
  try {
    const { quantite_realisee, cout_realise } = req.body;
    const update = { quantite_realisee };
    if (cout_realise !== undefined) update.cout_realise = cout_realise;

    const of_ = await OrdreFabrication.findById(req.params.id);
    if (!of_) return res.status(404).json({ success: false, message: 'OF non trouvé' });

    of_.quantite_realisee = quantite_realisee;
    if (cout_realise !== undefined) of_.cout_realise = cout_realise;
    if (quantite_realisee >= of_.quantite_lancee) {
      of_.statut = 'termine';
      of_.date_fin_reelle = new Date();
    } else {
      of_.statut = 'en_cours';
    }
    await of_.save();
    res.json({ success: true, data: of_ });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

export default router;