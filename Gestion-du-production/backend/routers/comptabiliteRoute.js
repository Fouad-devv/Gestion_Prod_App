import express from 'express';
import EcritureComptable from '../models/EcritureComptable.js';

const router = express.Router();

// GET /api/comptabilite?type=vente&debut=2024-01-01&fin=2024-12-31
router.get('/', async (req, res) => {
  try {
    const filtre = {};
    if (req.query.type)  filtre.type  = req.query.type;
    if (req.query.valide !== undefined) filtre.valide = req.query.valide === 'true';
    if (req.query.debut || req.query.fin) {
      filtre.date_ecriture = {};
      if (req.query.debut) filtre.date_ecriture.$gte = new Date(req.query.debut);
      if (req.query.fin)   filtre.date_ecriture.$lte = new Date(req.query.fin);
    }
    const { page = 1, limit = 100 } = req.query;
    const ecritures = await EcritureComptable.find(filtre)
      .populate('article', 'code libelle')
      .sort({ date_ecriture: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));
    const total = await EcritureComptable.countDocuments(filtre);
    res.json({ success: true, data: ecritures, total, page: Number(page) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const e = await EcritureComptable.findById(req.params.id).populate('article', 'code libelle');
    if (!e) return res.status(404).json({ success: false, message: 'Écriture non trouvée' });
    res.json({ success: true, data: e });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/comptabilite  — saisie manuelle
router.post('/', async (req, res) => {
  try {
    const ecriture = new EcritureComptable({ ...req.body, cree_par: req.userId });
    await ecriture.save();
    res.status(201).json({ success: true, data: ecriture });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// PATCH /api/comptabilite/:id/valider
router.patch('/:id/valider', async (req, res) => {
  try {
    const e = await EcritureComptable.findByIdAndUpdate(
      req.params.id,
      { valide: true },
      { new: true }
    );
    res.json({ success: true, data: e });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// GET /api/comptabilite/export/csv  — simple CSV export
router.get('/export/csv', async (req, res) => {
  try {
    const ecritures = await EcritureComptable.find({ valide: true })
      .populate('article', 'code')
      .lean();
    const headers = 'numero,date,type,libelle,debit,credit,compte_debit,compte_credit\n';
    const rows = ecritures.map((e) =>
      [
        e.numero,
        new Date(e.date_ecriture).toISOString().split('T')[0],
        e.type,
        `"${e.libelle}"`,
        e.montant_debit,
        e.montant_credit,
        e.compte_debit,
        e.compte_credit,
      ].join(',')
    );
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="ecritures.csv"');
    res.send(headers + rows.join('\n'));
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;