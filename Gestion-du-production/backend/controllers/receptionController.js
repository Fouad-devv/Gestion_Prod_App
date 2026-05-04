import mongoose from 'mongoose';
import { Reception, Livraison } from '../models/SuiviReception.js';
import OrdreAchat from '../models/OrdreAchat.js';
import Commande from '../models/Commande.js';
import EcritureComptable from '../models/EcritureComptable.js';
import { appliquerMouvement } from './stockController.js';

// POST /api/receptions
export const creerReception = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const { ordre_achat, quantite_recue, lot, notes } = req.body;

    const oa = await OrdreAchat.findById(ordre_achat).session(session);
    if (!oa) throw new Error('Ordre d\'achat non trouvé');

    const reception = new Reception({
      ordre_achat,
      article: oa.article,
      quantite_attendue: oa.quantite_commandee - oa.quantite_recue,
      quantite_recue,
      lot,
      cree_par: req.userId,
      notes,
    });
    await reception.save({ session });

    // Update OA
    oa.quantite_recue += quantite_recue;
    oa.statut = oa.quantite_recue >= oa.quantite_commandee ? 'recu' : 'partiellement_recu';
    oa.date_livraison_reelle = new Date();
    await oa.save({ session });

    // Stock movement
    await appliquerMouvement({
      article: oa.article,
      type: 'entree',
      source: 'OA',
      source_ref: oa.numero,
      quantite: quantite_recue,
      lot,
      userId: req.userId,
      session,
    });

    // Accounting entry — double-entry: debit stock MP (3101), credit fournisseurs (4011)
    const montantReception = quantite_recue * (oa.prix_unitaire || 0);
    const ecriture = new EcritureComptable({
      type: 'entree_stock',
      source: 'reception',
      source_ref: reception.numero,
      article: oa.article,
      quantite: quantite_recue,
      montant_debit:  montantReception,
      montant_credit: montantReception,
      compte_debit: '3101',
      compte_credit: '4011',
      libelle: `Réception ${reception.numero} — OA ${oa.numero}`,
      cree_par: req.userId,
    });
    await ecriture.save({ session });

    await session.commitTransaction();
    res.status(201).json({ success: true, data: reception });
  } catch (err) {
    await session.abortTransaction();
    res.status(400).json({ success: false, message: err.message });
  } finally {
    session.endSession();
  }
};

// GET /api/receptions
export const getReceptions = async (req, res) => {
  try {
    const receptions = await Reception.find()
      .populate('ordre_achat', 'numero fournisseur')
      .populate('article', 'code libelle')
      .sort({ createdAt: -1 });
    res.json({ success: true, data: receptions });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/livraisons
export const creerLivraison = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const { commande, lignes, transporteur, numero_suivi } = req.body;

    const cmd = await Commande.findById(commande).session(session);
    if (!cmd) throw new Error('Commande non trouvée');

    const livraison = new Livraison({
      commande,
      lignes,
      transporteur,
      numero_suivi,
      cree_par: req.userId,
    });
    await livraison.save({ session });

    // Update each ligne commande + stock sortie
    for (const ligne of lignes) {
      const cmdLigne = cmd.lignes.id(ligne.ligne_commande_id);
      if (cmdLigne) {
        cmdLigne.quantite_livree += ligne.quantite_livree;
        if (cmdLigne.quantite_livree >= cmdLigne.quantite) {
          cmdLigne.statut_ligne = 'livre';
        } else {
          cmdLigne.statut_ligne = 'partiellement_livre';
        }
      }

      await appliquerMouvement({
        article: ligne.article,
        type: 'sortie',
        source: 'livraison',
        source_ref: livraison.numero,
        quantite: ligne.quantite_livree,
        userId: req.userId,
        session,
      });
    }

    // Update commande status
    const toutesLivrees = cmd.lignes.every((l) => l.statut_ligne === 'livre');
    cmd.statut = toutesLivrees ? 'livree' : 'en_cours';
    await cmd.save({ session });

    // Accounting
    const montantTotal = lignes.reduce((s, l) => {
      const cmdLigne = cmd.lignes.id(l.ligne_commande_id);
      return s + l.quantite_livree * (cmdLigne?.prix_unitaire || 0);
    }, 0);

    // Accounting entry — double-entry: debit clients (4111), credit ventes PF (7001)
    await new EcritureComptable({
      type: 'vente',
      source: 'livraison',
      source_ref: livraison.numero,
      montant_debit:  montantTotal,
      montant_credit: montantTotal,
      compte_debit: '4111',
      compte_credit: '7001',
      libelle: `Livraison ${livraison.numero} — CMD ${cmd.numero}`,
      cree_par: req.userId,
    }).save({ session });

    await session.commitTransaction();
    res.status(201).json({ success: true, data: livraison });
  } catch (err) {
    await session.abortTransaction();
    res.status(400).json({ success: false, message: err.message });
  } finally {
    session.endSession();
  }
};

// GET /api/livraisons
export const getLivraisons = async (req, res) => {
  try {
    const livraisons = await Livraison.find()
      .populate('commande', 'numero client montant_total')
      .populate('lignes.article', 'code libelle unite')
      .sort({ createdAt: -1 });
    res.json({ success: true, data: livraisons });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PATCH /api/livraisons/:id/statut
export const updateLivraisonStatut = async (req, res) => {
  try {
    const { statut } = req.body;
    const allowed = ['prepare', 'expedie', 'livre', 'retourne'];
    if (!allowed.includes(statut)) {
      return res.status(400).json({ success: false, message: `Statut invalide: ${statut}` });
    }
    const liv = await Livraison.findByIdAndUpdate(
      req.params.id,
      { statut },
      { new: true }
    ).populate('commande', 'numero client');
    if (!liv) return res.status(404).json({ success: false, message: 'Livraison non trouvée' });
    res.json({ success: true, data: liv });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};