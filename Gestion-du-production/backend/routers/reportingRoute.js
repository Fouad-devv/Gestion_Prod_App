import express from 'express';
import {
  tauxService,
  encoursOF,
  couvertureStock,
  chargesRessources,
  dashboard,
} from '../controllers/reportingController.js';

const router = express.Router();

router.get('/dashboard',         dashboard);
router.get('/taux-service',      tauxService);
router.get('/encours-of',        encoursOF);
router.get('/couverture-stock',  couvertureStock);
router.get('/charges',           chargesRessources);

export default router;