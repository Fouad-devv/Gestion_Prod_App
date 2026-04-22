import express from 'express';
import {
  getAllStocks,
  getStockByArticle,
  getMouvements,
  ajusterStock,
  getAlertes,
} from '../controllers/stockController.js';

const router = express.Router();

router.get('/',                             getAllStocks);
router.get('/alertes',                      getAlertes);
router.get('/article/:articleId',           getStockByArticle);
router.get('/article/:articleId/mouvements', getMouvements);
router.post('/ajustement',                  ajusterStock);

export default router;