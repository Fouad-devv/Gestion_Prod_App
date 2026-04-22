import express from 'express';
import PIC from '../models/PIC.js';

const router = express.Router();

// GET /api/pic?annee=2024
router.get('/', async (req, res) => {
  try {
    const filtre = {};
    if (req.query.annee) filtre.annee = Number(req.query.annee);
    const pics = await PIC.find(filtre).populate('article', 'code libelle unite');
    res.json({ success: true, data: pics });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/pic/:articleId/:annee
router.get('/:articleId/:annee', async (req, res) => {
  try {
    const pic = await PIC.findOne({
      article: req.params.articleId,
      annee: Number(req.params.annee),
    }).populate('article', 'code libelle unite');
    if (!pic) return res.status(404).json({ success: false, message: 'PIC non trouvé' });
    res.json({ success: true, data: pic });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/pic  — create or update for article+annee (upsert)
router.post('/', async (req, res) => {
  try {
    const { article, annee, periodes } = req.body;
    const pic = await PIC.findOneAndUpdate(
      { article, annee },
      { article, annee, periodes, cree_par: req.userId },
      { upsert: true, new: true, runValidators: true }
    ).populate('article', 'code libelle');
    res.status(201).json({ success: true, data: pic });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// PATCH /api/pic/:id/valider
router.patch('/:id/valider', async (req, res) => {
  try {
    const pic = await PIC.findByIdAndUpdate(
      req.params.id,
      { valide: true },
      { new: true }
    );
    res.json({ success: true, data: pic });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// PUT /api/pic/:id/periode  — update a single month cell
router.put('/:id/periode', async (req, res) => {
  try {
    const { mois, champ, valeur } = req.body; // champ: 'prevision_ventes' etc.
    const pic = await PIC.findById(req.params.id);
    if (!pic) return res.status(404).json({ success: false, message: 'PIC non trouvé' });

    const periode = pic.periodes.find((p) => p.mois === mois);
    if (!periode) return res.status(404).json({ success: false, message: 'Période non trouvée' });

    periode[champ] = valeur;
    await pic.save();
    res.json({ success: true, data: pic });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

export default router;