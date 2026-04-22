import { Stock } from '../models/Stock.js';
import OrdreFabrication from '../models/OrdreFabrication.js';
import OrdreAchat from '../models/OrdreAchat.js';
import Commande from '../models/Commande.js';
import Ressource from '../models/Ressource.js';
import { SuiviFabrication } from '../models/SuiviReception.js';

// GET /api/reporting/taux-service
export const tauxService = async (req, res) => {
  try {
    const { debut, fin } = req.query;
    const filtre = {};
    if (debut) filtre.date_livraison = { $gte: new Date(debut) };
    if (fin) filtre.date_livraison = { ...filtre.date_livraison, $lte: new Date(fin) };

    const commandes = await Commande.find({ statut: { $in: ['livree', 'en_cours'] } }).lean();
    const total = commandes.length;
    const livreesATemps = commandes.filter((c) => {
      if (c.statut !== 'livree') return false;
      // check if all lines delivered on time
      return c.lignes.every(
        (l) => !l.date_livraison_confirmee || !l.date_livraison_souhaitee ||
          new Date(l.date_livraison_confirmee) <= new Date(l.date_livraison_souhaitee)
      );
    }).length;

    res.json({
      success: true,
      data: {
        total_commandes: total,
        livrees_a_temps: livreesATemps,
        taux_service: total > 0 ? Math.round((livreesATemps / total) * 100) : 0,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/reporting/encours-of
export const encoursOF = async (req, res) => {
  try {
    const ofs = await OrdreFabrication.find({ statut: { $in: ['lance', 'en_cours'] } })
      .populate('article', 'code libelle')
      .populate('operations.ressource', 'code libelle');

    const parRessource = {};
    for (const of_ of ofs) {
      for (const op of of_.operations) {
        if (!op.ressource) continue;
        const key = op.ressource._id.toString();
        if (!parRessource[key]) {
          parRessource[key] = { ressource: op.ressource, ofs: [], charge_totale: 0 };
        }
        parRessource[key].ofs.push({
          numero: of_.numero,
          article: of_.article,
          operation: op.libelle,
          temps_prevu: op.temps_prevu,
          temps_realise: op.temps_realise,
          statut: op.statut,
        });
        parRessource[key].charge_totale += op.temps_prevu;
      }
    }

    res.json({ success: true, data: Object.values(parRessource) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/reporting/couverture-stock
export const couvertureStock = async (req, res) => {
  try {
    const stocks = await Stock.find().populate('article', 'code libelle delai_approvisionnement type');
    const result = stocks.map((s) => {
      const besoinJournalierEstime = 5; // TODO: compute from PDP
      const joursCouverture = besoinJournalierEstime > 0
        ? Math.round(s.quantite_disponible / besoinJournalierEstime)
        : null;
      return {
        article: s.article,
        quantite_disponible: s.quantite_disponible,
        jours_couverture: joursCouverture,
        alerte: joursCouverture !== null && joursCouverture < (s.article?.delai_approvisionnement || 7),
      };
    });
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/reporting/charges  — charge vs capacité par ressource/semaine
export const chargesRessources = async (req, res) => {
  try {
    const ressources = await Ressource.find({ actif: true }).lean();
    const ofs = await OrdreFabrication.find({ statut: { $in: ['planifie', 'lance', 'en_cours'] } })
      .populate('operations.ressource').lean();

    const result = ressources.map((r) => {
      const charges = [];
      for (const of_ of ofs) {
        for (const op of of_.operations) {
          if (op.ressource?._id?.toString() === r._id.toString()) {
            const semaine = op.date_debut_prevue
              ? `S${Math.ceil((new Date(op.date_debut_prevue) - new Date(new Date().getFullYear(), 0, 1)) / 604800000)}`
              : 'S?';
            charges.push({ semaine, temps_prevu: op.temps_prevu, of: of_.numero });
          }
        }
      }
      return {
        ressource: { code: r.code, libelle: r.libelle },
        capacite_hebdomadaire: r.capacite_hebdomadaire,
        charges,
        charge_totale: charges.reduce((s, c) => s + c.temps_prevu, 0),
        taux_charge: r.capacite_hebdomadaire
          ? Math.round((charges.reduce((s, c) => s + c.temps_prevu, 0) / r.capacite_hebdomadaire) * 100)
          : 0,
      };
    });

    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/reporting/dashboard  — summary KPIs for homepage
export const dashboard = async (req, res) => {
  try {
    const [
      nbOFEnCours,
      nbOAEnAttente,
      nbCommandesOuvertes,
      alertesStock,
    ] = await Promise.all([
      OrdreFabrication.countDocuments({ statut: { $in: ['lance', 'en_cours'] } }),
      OrdreAchat.countDocuments({ statut: { $in: ['propose', 'confirme', 'en_cours'] } }),
      Commande.countDocuments({ statut: { $in: ['confirmee', 'en_cours'] } }),
      (async () => {
        const stocks = await Stock.find().populate('article', 'stock_securite').lean();
        return stocks.filter((s) => s.quantite_disponible <= (s.article?.stock_securite || 0)).length;
      })(),
    ]);

    res.json({
      success: true,
      data: {
        of_en_cours: nbOFEnCours,
        oa_en_attente: nbOAEnAttente,
        commandes_ouvertes: nbCommandesOuvertes,
        alertes_stock: alertesStock,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};