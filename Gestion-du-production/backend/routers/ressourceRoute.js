import express from 'express';
import Ressource from '../models/Ressource.js';
import { crudController } from '../controllers/crudController.js';

const router = express.Router();
const ctrl = crudController(Ressource);

router.get('/',       ctrl.getAll);
router.get('/:id',    ctrl.getOne);
router.post('/',      ctrl.create);
router.put('/:id',    ctrl.update);
router.delete('/:id', ctrl.remove);

export default router;