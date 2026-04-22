import express from 'express';
import OrdreAchat from '../models/OrdreAchat.js';
import { crudController } from '../controllers/crudController.js';
import { generateOAForOF } from '../services/mrpServices.js';

const router = express.Router();
const ctrl = crudController(OrdreAchat, [
  { path: 'article', select: 'code libelle unite' },
]);

// --------------------
// CRUD / OA routes
// --------------------
router.get('/', async (req, res) => {
  try {
    const filtre = {};
    if (req.query.statut)  filtre.statut  = req.query.statut;
    if (req.query.article) filtre.article = req.query.article;
    const oas = await OrdreAchat.find(filtre)
      .populate('article', 'code libelle unite')
      .populate('of_ref', 'numero')
      .sort({ date_livraison_prevue: 1 });
    res.json({ success: true, data: oas });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/:id', ctrl.getOne);
router.post('/', ctrl.create);
router.put('/:id', ctrl.update);

// PATCH /api/oa/:id/confirmer
router.patch('/:id/confirmer', async (req, res) => {
  try {
    const oa = await OrdreAchat.findByIdAndUpdate(
      req.params.id,
      { statut: 'confirme' },
      { new: true }
    );
    res.json({ success: true, data: oa });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// PATCH /api/oa/:id/annuler — supprime l'OA de la base
router.patch('/:id/annuler', async (req, res) => {
  try {
    await OrdreAchat.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// --------------------
// Generate OA from OF
// POST /api/oa/generate/:ofId
// --------------------
router.post('/generate/:ofId', async (req, res) => {
  try {
    const oa = await generateOAForOF(req.params.ofId);
    if (!oa) return res.json({ success: true, message: 'Stock suffisant, aucun OA nécessaire' });
    res.json({ success: true, data: oa });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

export default router;