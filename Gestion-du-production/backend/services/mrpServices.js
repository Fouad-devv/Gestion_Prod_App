import OrdreFabrication from '../models/OrdreFabrication.js';
import OrdreAchat from '../models/OrdreAchat.js';
import { Stock } from '../models/Stock.js';
import Article from '../models/Article.js';
import Nomenclature from '../models/Nomenclature.js';

/**
 * Recursively explode BOM through SF levels to collect all MP components
 * with their accumulated quantities (including rebut at each level).
 * Returns: [{ article, quantite }] for every MP leaf
 */
export async function exploserBOM(articleId, quantite, visited = new Set()) {
  const key = articleId.toString();
  if (visited.has(key)) return []; // circular guard
  visited.add(key);

  const nom = await Nomenclature.findOne({ article_parent: articleId }).lean();
  if (!nom || !nom.composants.length) return [];

  const result = [];

  for (const comp of nom.composants) {
    // Apply rebut at this level
    const qteAvecRebut = quantite * comp.quantite * (1 + (comp.taux_rebut || 0) / 100);

    const art = await Article.findById(comp.article).lean();
    if (!art || !art.actif) continue;

    if (art.type === 'MP') {
      result.push({ article: art, quantite: qteAvecRebut });
    } else if (art.type === 'SF' || art.type === 'PF') {
      // Recurse into SF/PF to find their MP children
      const sub = await exploserBOM(comp.article, qteAvecRebut, visited);
      result.push(...sub);
    }
  }

  return result;
}

export async function generateOAForOF(ofId) {
  const of = await OrdreFabrication.findById(ofId).populate('article').lean();
  if (!of) throw new Error('OF introuvable');

  // Never generate OA for a finished or cancelled OF — production is done
  if (of.statut === 'termine' || of.statut === 'annule') {
    console.log(`[MRP] OF ${of.numero} est "${of.statut}" — génération OA ignorée`);
    return null;
  }

  // Recursively explode BOM starting from the PF article
  const mpLeaves = await exploserBOM(of.article._id, of.quantite_lancee);
  if (!mpLeaves.length) {
    console.log(`[MRP] OF ${of.numero} — aucun composant MP trouvé dans la nomenclature`);
    return null;
  }

  // Group by article (same MP can appear in multiple BOM paths)
  const grouped = {};
  for (const { article, quantite } of mpLeaves) {
    const id = article._id.toString();
    if (grouped[id]) {
      grouped[id].quantite += quantite;
    } else {
      grouped[id] = { article, quantite };
    }
  }

  console.log(`[MRP] OF ${of.numero} (${of.article.code} × ${of.quantite_lancee}) — ${Object.keys(grouped).length} MP composant(s):`);
  for (const { article, quantite } of Object.values(grouped)) {
    console.log(`  → ${article.code}: ${quantite.toFixed(4)} ${article.unite}`);
  }

  // Get stocks in bulk
  const articleIds = Object.keys(grouped);
  const stocks = await Stock.find({ article: { $in: articleIds } }).lean();
  const stockMap = Object.fromEntries(stocks.map(s => [s.article.toString(), s]));

  const oasCreated = [];

  for (const { article, quantite } of Object.values(grouped)) {
    const artId = article._id.toString();
    const stock = stockMap[artId];
    const qteNette = stock ? (stock.quantite_disponible - stock.quantite_reservee) : 0;
    const ss = article.stock_securite || 0;
    // Order enough to cover the production need AND keep safety stock intact
    const rawNeeded = Math.max(0, quantite + ss - qteNette);

    if (rawNeeded <= 0) {
      console.log(`  ✓ ${article.code}: stock suffisant (dispo=${qteNette}, besoin=${quantite.toFixed(2)}, SS=${ss}), pas d'OA`);
      continue;
    }

    // Round up to nearest lot multiple
    const lot = Math.max(article.lot_minimum || 1, 1);
    const neededQty = Math.ceil(rawNeeded / lot) * lot;

    const delaiJours = article.delai_approvisionnement || 0;
    const base = of.date_lancement ? new Date(of.date_lancement) : new Date();
    const dateLivraison = new Date(base.getTime() + delaiJours * 24 * 60 * 60 * 1000);

    try {
      const oa = new OrdreAchat({
        article: article._id,
        fournisseur: { nom: article.fournisseur_principal || 'À définir' },
        of_ref: [ofId],
        quantite_commandee: neededQty,
        prix_unitaire: article.cout_unitaire || 0,
        date_livraison_prevue: dateLivraison,
        statut: 'propose',
        origine: 'CBN',
        cree_par: 'MRP_AUTO',
        notes: `OA généré pour OF ${of.numero} (${article.code})`,
      });
      await oa.save();

      if (stock) {
        await Stock.updateOne(
          { article: article._id },
          { $inc: { quantite_en_commande: neededQty } }
        );
      }

      oasCreated.push(oa);
      console.log(`  ✅ OA créé: ${article.code} × ${neededQty.toFixed(4)}`);
    } catch (err) {
      console.error(`  ❌ Erreur OA ${article.code}:`, err.message);
    }
  }

  return oasCreated.length > 0 ? oasCreated : null;
}
