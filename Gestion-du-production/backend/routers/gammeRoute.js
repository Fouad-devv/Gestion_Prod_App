import express from 'express';
import Gamme from '../models/Gamme.js';
import { crudController } from '../controllers/crudController.js';

const router = express.Router();
const ctrl = crudController(Gamme, [
  { path: 'article', select: 'code libelle' },
  { path: 'operations.ressource', select: 'code libelle capacite_journaliere' },
]);

router.get('/',       ctrl.getAll);
router.get('/:id',    ctrl.getOne);

router.get('/by-article/:articleId', async (req, res) => {
  try {
    const gamme = await Gamme.findOne({ article: req.params.articleId })
      .populate('article', 'code libelle')
      .populate('operations.ressource', 'code libelle');
    if (!gamme) return res.status(404).json({ success: false, message: 'Gamme non trouvée' });
    res.json({ success: true, data: gamme });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/',      ctrl.create);
router.put('/:id',    ctrl.update);
router.delete('/:id', ctrl.remove);

export default router;