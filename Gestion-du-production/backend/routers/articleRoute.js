import express from 'express';
import Article from '../models/Article.js';
import { crudController } from '../controllers/crudController.js';

const router = express.Router();
const ctrl = crudController(Article);

// GET /api/articles?type=PF&actif=true
router.get('/', async (req, res) => {
  try {
    const filtre = {};
    if (req.query.type) filtre.type = req.query.type;
    if (req.query.actif !== undefined) filtre.actif = req.query.actif === 'true';
    const articles = await Article.find(filtre).lean();
    res.json({ success: true, data: articles });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/:id',    ctrl.getOne);
router.post('/',      ctrl.create);
router.put('/:id',    ctrl.update);
router.delete('/:id', ctrl.remove);

export default router;