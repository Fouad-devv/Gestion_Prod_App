import express from 'express';
import { lancerCBN, getRuns, getResultats, getPropositions } from '../controllers/cbnController.js';

const router = express.Router();

router.post('/lancer',               lancerCBN);        // déclenche le calcul MRP
router.get('/runs',                  getRuns);           // historique des runs
router.get('/resultats/:run_id',     getResultats);      // résultats par article
router.get('/propositions',          getPropositions);   // OF/OA encore en attente de validation

export default router;