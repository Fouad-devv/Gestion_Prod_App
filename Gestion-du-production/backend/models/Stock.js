import mongoose from 'mongoose';

// ─── Stock (état actuel) ───────────────────────────────────────────────────
const stockSchema = new mongoose.Schema(
  {
    article: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Article',
      required: true,
      unique: true,
    },
    quantite_disponible: { type: Number, default: 0 },
    quantite_reservee: { type: Number, default: 0 },   // reservé pour OF/commandes
    quantite_en_commande: { type: Number, default: 0 }, // OA en cours
    emplacement: { type: String, default: 'MAGASIN' },
    date_derniere_maj: { type: Date, default: Date.now },
    valeur_stock: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// quantite_nette = disponible - reservee
stockSchema.virtual('quantite_nette').get(function () {
  return this.quantite_disponible - this.quantite_reservee;
});

// ─── Mouvement de stock ────────────────────────────────────────────────────
const mouvementStockSchema = new mongoose.Schema(
  {
    article: { type: mongoose.Schema.Types.ObjectId, ref: 'Article', required: true },
    type: {
      type: String,
      enum: ['entree', 'sortie', 'ajustement', 'transfert'],
      required: true,
    },
    source: {
      type: String,
      enum: ['OF', 'OA', 'livraison', 'inventaire', 'retour', 'manuel'],
      required: true,
    },
    source_ref: { type: String }, // numéro OF, OA, livraison...
    quantite: { type: Number, required: true },
    quantite_avant: { type: Number },
    quantite_apres: { type: Number },
    lot: { type: String },
    date_mouvement: { type: Date, default: Date.now },
    cree_par: { type: String },
    notes: { type: String },
  },
  { timestamps: true }
);

mouvementStockSchema.index({ article: 1, date_mouvement: -1 });

export const Stock = mongoose.model('Stock', stockSchema);
export const MouvementStock = mongoose.model('MouvementStock', mouvementStockSchema);