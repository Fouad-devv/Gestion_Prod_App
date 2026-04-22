import express from 'express';
import Commande from '../models/Commande.js';
import { crudController } from '../controllers/crudController.js';

const router = express.Router();
const ctrl = crudController(Commande, [
  { path: 'lignes.article', select: 'code libelle unite' },
]);

// GET /api/commandes?statut=confirmee
router.get('/', async (req, res) => {
  try {
    const filtre = {};
    if (req.query.statut) filtre.statut = req.query.statut;
    if (req.query.client) filtre['client.nom'] = new RegExp(req.query.client, 'i');
    const commandes = await Commande.find(filtre)
      .populate('lignes.article', 'code libelle unite')
      .sort({ createdAt: -1 });
    res.json({ success: true, data: commandes });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/:id', ctrl.getOne);
router.post('/',   ctrl.create);
router.put('/:id', ctrl.update);

// PATCH /api/commandes/:id/confirmer
router.patch('/:id/confirmer', async (req, res) => {
  try {
    const cmd = await Commande.findByIdAndUpdate(
      req.params.id,
      { statut: 'confirmee' },
      { new: true }
    );
    res.json({ success: true, data: cmd });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// PATCH /api/commandes/:id/annuler
router.patch('/:id/annuler', async (req, res) => {
  try {
    const cmd = await Commande.findByIdAndUpdate(
      req.params.id,
      { statut: 'annulee' },
      { new: true }
    );
    res.json({ success: true, data: cmd });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

export default router;