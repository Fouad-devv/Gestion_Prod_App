import express from 'express';
import Nomenclature from '../models/Nomenclature.js';
import { crudController } from '../controllers/crudController.js';

const router = express.Router();
const ctrl = crudController(Nomenclature, [
  { path: 'article_parent', select: 'code libelle type' },
  { path: 'composants.article', select: 'code libelle unite type' },
]);

router.get('/',       ctrl.getAll);
router.get('/:id',    ctrl.getOne);

// GET by article_parent
router.get('/by-article/:articleId', async (req, res) => {
  try {
    const nom = await Nomenclature.findOne({ article_parent: req.params.articleId })
      .populate('article_parent', 'code libelle')
      .populate('composants.article', 'code libelle unite type');
    if (!nom) return res.status(404).json({ success: false, message: 'Nomenclature non trouvée' });
    res.json({ success: true, data: nom });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/',      ctrl.create);
router.put('/:id',    ctrl.update);
router.delete('/:id', ctrl.remove);

export default router;