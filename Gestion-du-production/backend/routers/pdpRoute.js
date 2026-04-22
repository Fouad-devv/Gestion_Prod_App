import express from 'express';
import PDP from '../models/PDP.js';

const router = express.Router();

// GET /api/pdp?annee=2024&article=xxx
router.get('/', async (req, res) => {
  try {
    const filtre = {};
    if (req.query.annee)    filtre.annee    = Number(req.query.annee);
    if (req.query.article)  filtre.article  = req.query.article;
    const pdps = await PDP.find(filtre).populate('article', 'code libelle unite type');
    res.json({ success: true, data: pdps });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/pdp/:articleId/:annee
router.get('/:articleId/:annee', async (req, res) => {
  try {
    const pdp = await PDP.findOne({
      article: req.params.articleId,
      annee: Number(req.params.annee),
    }).populate('article', 'code libelle unite');
    if (!pdp) return res.status(404).json({ success: false, message: 'PDP non trouvé' });
    res.json({ success: true, data: pdp });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PATCH /api/pdp/:id/fill-weeks — ensure all 52 weeks exist
router.patch('/:id/fill-weeks', async (req, res) => {
  try {
    const pdp = await PDP.findById(req.params.id);
    if (!pdp) return res.status(404).json({ success: false, message: 'PDP non trouvé' });

    for (let s = 1; s <= 52; s++) {
      const exists = pdp.semaines.some(w => w.semaine === s && w.annee === pdp.annee);
      if (!exists) {
        pdp.semaines.push({
          semaine: s, annee: pdp.annee,
          besoin_brut: 0, stock_disponible: 0,
          besoin_net: 0, quantite_planifiee: 0,
          stock_projete: 0, ferme: false,
        });
      }
    }

    pdp.semaines.sort((a, b) => a.annee !== b.annee ? a.annee - b.annee : a.semaine - b.semaine);
    await pdp.save();
    res.json({ success: true, data: pdp });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// POST /api/pdp  — upsert
router.post('/', async (req, res) => {
  try {
    const { article, annee, semaines, horizon_semaines } = req.body;
    const pdp = await PDP.findOneAndUpdate(
      { article, annee },
      { article, annee, semaines, horizon_semaines, cree_par: req.userId },
      { upsert: true, new: true, runValidators: true }
    ).populate('article', 'code libelle');
    res.status(201).json({ success: true, data: pdp });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// PUT /api/pdp/:id/semaine — update a single week cell
// Body: { semaine, annee, champ, valeur } OR { semaine, annee, besoin_brut: X, quantite_planifiee: Y, ... }
router.put('/:id/semaine', async (req, res) => {
  try {
    const { semaine, annee, champ, valeur, ...rest } = req.body;
    const pdp = await PDP.findById(req.params.id);
    if (!pdp) return res.status(404).json({ success: false, message: 'PDP non trouvé' });

    const sem = pdp.semaines.find((s) => s.semaine === semaine && s.annee === annee);
    if (!sem) return res.status(404).json({ success: false, message: 'Semaine non trouvée' });

    // Support both formats: { champ, valeur } and { besoin_brut: X, ... }
    if (champ !== undefined && valeur !== undefined) {
      sem[champ] = valeur;
    } else {
      const editableFields = ['besoin_brut', 'quantite_planifiee'];
      editableFields.forEach(f => { if (rest[f] !== undefined) sem[f] = rest[f]; });
    }

    await pdp.save();
    res.json({ success: true, data: pdp });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// POST /api/pdp/push-besoin — inject commande demand into PDP (find-or-create)
router.post('/push-besoin', async (req, res) => {
  try {
    const { article, annee, semaine, quantite } = req.body;
    if (!article || !annee || !semaine || !quantite) {
      return res.status(400).json({ success: false, message: 'article, annee, semaine, quantite requis' });
    }

    let pdp = await PDP.findOne({ article, annee });

    if (!pdp) {
      // Create PDP with 52 weeks covering the full year
      const semaines = Array.from({ length: 52 }, (_, i) => ({
        semaine: i + 1, annee, besoin_brut: 0, stock_disponible: 0,
        besoin_net: 0, quantite_planifiee: 0, stock_projete: 0, ferme: false,
      }));
      pdp = new PDP({ article, annee, semaines, cree_par: req.userId });
    }

    // Find or add the target week
    let sem = pdp.semaines.find(s => s.semaine === semaine && s.annee === annee);
    if (!sem) {
      pdp.semaines.push({
        semaine, annee, besoin_brut: 0, stock_disponible: 0,
        besoin_net: 0, quantite_planifiee: 0, stock_projete: 0, ferme: false,
      });
      sem = pdp.semaines[pdp.semaines.length - 1];
    }

    // Accumulate (don't overwrite — multiple commandes can add to same week)
    sem.besoin_brut = (sem.besoin_brut || 0) + Number(quantite);
    await pdp.save();

    res.json({ success: true, data: pdp });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// PATCH /api/pdp/:id/fermer-semaine — figer une semaine (no CBN override)
router.patch('/:id/fermer-semaine', async (req, res) => {
  try {
    const { semaine, annee } = req.body;
    const pdp = await PDP.findById(req.params.id);
    const sem = pdp.semaines.find((s) => s.semaine === semaine && s.annee === annee);
    if (sem) { sem.ferme = true; await pdp.save(); }
    res.json({ success: true, data: pdp });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

export default router;