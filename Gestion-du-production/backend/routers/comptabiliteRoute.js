import express from 'express';
import EcritureComptable from '../models/EcritureComptable.js';

const router = express.Router();

// ── helpers ──────────────────────────────────────────────────────────────────
function buildFiltre(query) {
  const filtre = {};
  if (query.type)   filtre.type   = query.type;
  if (query.source) filtre.source = query.source;
  if (query.valide !== undefined && query.valide !== '')
    filtre.valide = query.valide === 'true';
  if (query.debut || query.fin) {
    filtre.date_ecriture = {};
    if (query.debut) filtre.date_ecriture.$gte = new Date(query.debut);
    if (query.fin)   filtre.date_ecriture.$lte = new Date(query.fin + 'T23:59:59');
  }
  return filtre;
}

// ── GET /api/comptabilite/stats — global aggregates (must be before /:id) ───
router.get('/stats', async (req, res) => {
  try {
    const filtre = buildFiltre(req.query);

    const [global, byType] = await Promise.all([
      EcritureComptable.aggregate([
        { $match: filtre },
        { $group: {
          _id: null,
          totalDebit:  { $sum: '$montant_debit'  },
          totalCredit: { $sum: '$montant_credit' },
          count:       { $sum: 1 },
          valides:     { $sum: { $cond: ['$valide', 1, 0] } },
        }},
      ]),
      EcritureComptable.aggregate([
        { $match: filtre },
        { $group: {
          _id:    '$type',
          count:  { $sum: 1 },
          debit:  { $sum: '$montant_debit'  },
          credit: { $sum: '$montant_credit' },
        }},
        { $sort: { _id: 1 } },
      ]),
    ]);

    const g = global[0] ?? { totalDebit: 0, totalCredit: 0, count: 0, valides: 0 };
    res.json({
      success: true,
      data: {
        totalDebit:  g.totalDebit,
        totalCredit: g.totalCredit,
        balance:     g.totalCredit - g.totalDebit,
        count:       g.count,
        valides:     g.valides,
        byType,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── GET /api/comptabilite — paginated list ───────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const filtre = buildFiltre(req.query);
    const page  = Math.max(1, Number(req.query.page)  || 1);
    const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 50));

    const [ecritures, total] = await Promise.all([
      EcritureComptable.find(filtre)
        .populate('article', 'code libelle')
        .sort({ date_ecriture: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      EcritureComptable.countDocuments(filtre),
    ]);

    res.json({ success: true, data: ecritures, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── GET /api/comptabilite/export/csv ────────────────────────────────────────
router.get('/export/csv', async (req, res) => {
  try {
    const filtre = buildFiltre(req.query);
    const ecritures = await EcritureComptable.find(filtre)
      .populate('article', 'code')
      .sort({ date_ecriture: -1 })
      .lean();

    const headers = [
      'numero', 'date', 'type', 'source', 'source_ref',
      'article', 'quantite', 'libelle',
      'compte_debit', 'montant_debit',
      'compte_credit', 'montant_credit',
      'valide',
    ].join(',');

    const rows = ecritures.map(e => [
      e.numero,
      new Date(e.date_ecriture).toISOString().split('T')[0],
      e.type,
      e.source ?? '',
      e.source_ref ?? '',
      e.article?.code ?? '',
      e.quantite ?? '',
      `"${(e.libelle ?? '').replace(/"/g, '""')}"`,
      e.compte_debit  ?? '',
      (e.montant_debit  ?? 0).toFixed(2),
      e.compte_credit ?? '',
      (e.montant_credit ?? 0).toFixed(2),
      e.valide ? 'oui' : 'non',
    ].join(','));

    const filename = `ecritures-${new Date().toISOString().slice(0, 10)}.csv`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send('﻿' + headers + '\n' + rows.join('\n')); // BOM for Excel UTF-8
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── GET /api/comptabilite/:id ────────────────────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const e = await EcritureComptable.findById(req.params.id)
      .populate('article', 'code libelle');
    if (!e) return res.status(404).json({ success: false, message: 'Écriture non trouvée' });
    res.json({ success: true, data: e });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── POST /api/comptabilite — saisie manuelle ─────────────────────────────────
router.post('/', async (req, res) => {
  try {
    const { montant_debit, montant_credit } = req.body;
    // In double-entry, both sides of the same transaction are equal
    const montant = Number(montant_debit || montant_credit || 0);
    if (montant <= 0) {
      return res.status(400).json({ success: false, message: 'Montant requis.' });
    }
    const ecriture = new EcritureComptable({
      ...req.body,
      montant_debit:  montant,
      montant_credit: montant,
      source: 'manuel',
      cree_par: req.userId,
    });
    await ecriture.save();
    res.status(201).json({ success: true, data: ecriture });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// ── PATCH /api/comptabilite/:id/valider ──────────────────────────────────────
router.patch('/:id/valider', async (req, res) => {
  try {
    const e = await EcritureComptable.findById(req.params.id);
    if (!e) return res.status(404).json({ success: false, message: 'Écriture non trouvée' });
    if (e.valide) return res.status(400).json({ success: false, message: 'Écriture déjà validée.' });
    e.valide = true;
    await e.save();
    res.json({ success: true, data: e });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

export default router;
