import express from 'express';
import {
  creerReception,
  getReceptions,
  creerLivraison,
  getLivraisons,
  updateLivraisonStatut,
} from '../controllers/receptionController.js';

const router = express.Router();

router.get('/receptions',              getReceptions);
router.post('/receptions',             creerReception);
router.get('/livraisons',              getLivraisons);
router.post('/livraisons',             creerLivraison);
router.patch('/livraisons/:id/statut', updateLivraisonStatut);

export default router;