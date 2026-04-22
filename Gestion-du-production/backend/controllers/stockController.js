import { Stock, MouvementStock } from '../models/Stock.js';
import EcritureComptable from '../models/EcritureComptable.js';

// Helper: apply a stock movement and persist it
export const appliquerMouvement = async ({
  article,
  type,       // 'entree' | 'sortie' | 'ajustement'
  source,     // 'OF' | 'OA' | 'livraison' | ...
  source_ref,
  quantite,
  lot,
  userId,
  notes,
  session,
}) => {
  // Get or create stock record
  let stock = await Stock.findOne({ article }).session(session ?? null);
  if (!stock) {
    stock = new Stock({ article, quantite_disponible: 0 });
  }

  const avant = stock.quantite_disponible;

  if (type === 'entree') {
    stock.quantite_disponible += quantite;
    if (source === 'OA') stock.quantite_en_commande = Math.max(0, stock.quantite_en_commande - quantite);
  } else if (type === 'sortie') {
    if (stock.quantite_disponible < quantite) {
      throw new Error(`Stock insuffisant pour article ${article}: disponible ${avant}, demandé ${quantite}`);
    }
    stock.quantite_disponible -= quantite;
  } else if (type === 'ajustement') {
    stock.quantite_disponible = quantite;
  }

  stock.date_derniere_maj = new Date();
  await stock.save({ session: session ?? undefined });

  // Mouvement log
  const mouvement = new MouvementStock({
    article,
    type,
    source,
    source_ref,
    quantite,
    quantite_avant: avant,
    quantite_apres: stock.quantite_disponible,
    lot,
    cree_par: userId,
    notes,
  });
  await mouvement.save({ session: session ?? undefined });

  return { stock, mouvement };
};

// GET /api/stocks
export const getAllStocks = async (req, res) => {
  try {
    const stocks = await Stock.find().populate('article', 'code libelle unite type stock_securite cout_unitaire');
    res.json({ success: true, data: stocks });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/stocks/:articleId
export const getStockByArticle = async (req, res) => {
  try {
    const stock = await Stock.findOne({ article: req.params.articleId })
      .populate('article', 'code libelle unite type stock_securite');
    if (!stock) return res.status(404).json({ success: false, message: 'Stock non trouvé' });
    res.json({ success: true, data: stock });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/stocks/:articleId/mouvements
export const getMouvements = async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const mouvements = await MouvementStock.find({ article: req.params.articleId })
      .sort({ date_mouvement: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));
    res.json({ success: true, data: mouvements });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/stocks/ajustement  — inventaire manuel
export const ajusterStock = async (req, res) => {
  try {
    const { article, quantite_nouvelle, notes } = req.body;
    const result = await appliquerMouvement({
      article,
      type: 'ajustement',
      source: 'inventaire',
      quantite: quantite_nouvelle,
      userId: req.userId,
      notes,
    });
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// GET /api/stocks/alertes — articles sous stock sécurité
export const getAlertes = async (req, res) => {
  try {
    const stocks = await Stock.find()
      .populate('article', 'code libelle stock_securite stock_minimum');
    const alertes = stocks.filter(
      (s) => s.article && s.quantite_disponible <= (s.article.stock_securite || 0)
    );
    res.json({ success: true, data: alertes, count: alertes.length });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};