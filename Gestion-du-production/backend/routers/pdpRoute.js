import express from 'express';
import PDP from '../models/PDP.js';
import Article from '../models/Article.js';
import { Stock } from '../models/Stock.js';
import Nomenclature from '../models/Nomenclature.js';
import OrdreAchat from '../models/OrdreAchat.js';
import OrdreFabrication from '../models/OrdreFabrication.js';

const router = express.Router();

// ─── ISO week helper ───────────────────────────────────────────────────────
function isoWeekYear(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 4 - (d.getDay() || 7));
  const yearStart = new Date(d.getFullYear(), 0, 1);
  return {
    semaine: Math.ceil((((d - yearStart) / 86400000) + 1) / 7),
    annee: d.getFullYear(),
  };
}

// ─── Single-article MRP calculation (recursive through BOM) ───────────────
async function runMRP(articleId, niveau, coefficient, parentId, bbExternal, periods) {
  const N = periods.length;
  const art = await Article.findById(articleId).lean();
  if (!art) return null;

  const SS = art.stock_securite || 0;
  const L  = Math.max(art.lot_minimum || 1, 1);
  // Lead time: days → periods (weeks), minimum 1
  const D  = art.delai_approvisionnement > 0
    ? Math.max(1, Math.round(art.delai_approvisionnement / 7))
    : 1;

  // ── Live stock ──────────────────────────────────────────────────────────
  const stockDoc = await Stock.findOne({ article: articleId }).lean();
  const OL = stockDoc
    ? Math.max(0, (stockDoc.quantite_disponible || 0) - (stockDoc.quantite_reservee || 0))
    : 0;

  // ── Gross requirements (BB) ────────────────────────────────────────────
  const BB = new Array(N).fill(0);
  if (niveau === 0) {
    // PF: pull from stored PDP (populated by Commandes → push-besoin)
    const pdp = await PDP.findOne({ article: articleId, annee: periods[0].annee }).lean();
    if (pdp) {
      periods.forEach((p, i) => {
        const sem = pdp.semaines.find(s => s.semaine === p.semaine && s.annee === p.annee);
        if (sem) BB[i] = sem.besoin_brut || 0;
      });
    }
  } else {
    // Component: BB driven by parent's OP_Début (passed in)
    bbExternal.forEach((v, i) => { BB[i] = Math.round(v * 100) / 100; });
  }

  // ── Open purchase orders arriving in each period ───────────────────────
  const OA_periods = new Array(N).fill(0);
  const oas = await OrdreAchat.find({
    article: articleId,
    statut: { $in: ['confirme', 'en_cours', 'partiellement_recu'] },
  }).lean();
  oas.forEach(oa => {
    if (!oa.date_livraison_prevue) return;
    const { semaine, annee } = isoWeekYear(oa.date_livraison_prevue);
    const idx = periods.findIndex(p => p.semaine === semaine && p.annee === annee);
    if (idx >= 0) OA_periods[idx] += Math.max(0, (oa.quantite_commandee || 0) - (oa.quantite_recue || 0));
  });

  // ── Existing production orders arriving in each period ─────────────────
  const OF_periods = new Array(N).fill(0);
  const ofs = await OrdreFabrication.find({
    article: articleId,
    statut: { $in: ['planifie', 'lance', 'en_cours'] },
  }).lean();
  ofs.forEach(of => {
    if (!of.date_fin_prevue) return;
    const { semaine, annee } = isoWeekYear(of.date_fin_prevue);
    const idx = periods.findIndex(p => p.semaine === semaine && p.annee === annee);
    if (idx >= 0) OF_periods[idx] += Math.max(0, (of.quantite_lancee || 0) - (of.quantite_realisee || 0));
  });

  // ── MRP calculation (forward pass) ────────────────────────────────────
  const SP       = new Array(N).fill(0);
  const OP_fin   = new Array(N).fill(0);
  const OP_debut = new Array(N).fill(0);

  let sp = OL;
  for (let t = 0; t < N; t++) {
    // Stock at end of period before new orders: carry-over + receipts - demand
    const sp_raw = sp + OA_periods[t] + OF_periods[t] - BB[t];

    if (sp_raw < SS) {
      // How many full lots do we need to cover SS?
      const qty   = Math.ceil((SS - sp_raw) / L) * L;
      OP_fin[t]   = qty;
      SP[t]       = Math.round((sp_raw + qty) * 10) / 10;
    } else {
      SP[t] = Math.round(sp_raw * 10) / 10;
    }

    // Schedule launch D periods before receipt
    const launchAt = t - D;
    if (launchAt >= 0) OP_debut[launchAt] += OP_fin[t];

    sp = SP[t];
  }

  // ── Recurse into BOM children ──────────────────────────────────────────
  const nom = await Nomenclature.findOne({ article_parent: articleId, actif: true })
    .populate('composants.article', 'code libelle type unite stock_securite lot_minimum delai_approvisionnement')
    .lean();

  const children = [];
  if (nom) {
    for (const comp of nom.composants) {
      const rebut  = 1 + (comp.taux_rebut || 0) / 100;
      const compBB = OP_debut.map(qty => qty * comp.quantite * rebut);
      const child  = await runMRP(
        comp.article._id, niveau + 1, comp.quantite, art._id, compBB, periods
      );
      if (child) children.push(child);
    }
  }

  return {
    _id: art._id,
    code: art.code,
    libelle: art.libelle,
    type: art.type,
    unite: art.unite,
    niveau,
    coefficient,
    parent_id: parentId,
    parametres: { SS, L, D, delai_jours: art.delai_approvisionnement || 0 },
    mrp: { OL, BB, SP, OP_fin, OP_debut, OA_arrivals: OA_periods, OF_arrivals: OF_periods },
    children,
  };
}

// Depth-first flatten, strip children array for clean JSON
function flattenTree(node) {
  const { children, ...rest } = node;
  return [rest, ...(children || []).flatMap(flattenTree)];
}

// ─── GET /api/pdp/mrp/:articleId?annee=2025&debut_semaine=1&periodes=10 ───
router.get('/mrp/:articleId', async (req, res) => {
  try {
    const {
      annee        = new Date().getFullYear(),
      debut_semaine = 1,
      periodes      = 10,
    } = req.query;

    const N         = Math.min(Math.max(Number(periodes), 1), 52);
    const startWeek = Math.min(Math.max(Number(debut_semaine), 1), 52);
    const startYear = Number(annee);

    // Build the period list, rolling over year boundary
    const periods = [];
    for (let i = 0; i < N; i++) {
      let w = startWeek + i;
      let y = startYear;
      while (w > 52) { w -= 52; y += 1; }
      periods.push({ semaine: w, annee: y, periode: i + 1 });
    }

    const tree = await runMRP(req.params.articleId, 0, 1, null, [], periods);
    if (!tree) return res.status(404).json({ success: false, message: 'Article non trouvé' });

    res.json({
      success: true,
      data: {
        periodes: N,
        debut_semaine: startWeek,
        debut_annee: startYear,
        periods,
        articles: flattenTree(tree),
      },
    });
  } catch (err) {
    console.error('[MRP]', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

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