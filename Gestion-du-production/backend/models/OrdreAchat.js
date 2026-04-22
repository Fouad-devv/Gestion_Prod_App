// models/OrdreAchat.js
import mongoose from 'mongoose';

const ordreAchatSchema = new mongoose.Schema(
  {
    numero: { type: String, unique: true },
    article: { type: mongoose.Schema.Types.ObjectId, ref: 'Article', required: true },
    fournisseur: {
      nom: { type: String, required: true },
      code: { type: String },
      contact: { type: String },
    },
    of_ref: [{ type: mongoose.Schema.Types.ObjectId, ref: 'OrdreFabrication' }], // OFs that need this OA
    stock_ref: { type: mongoose.Schema.Types.ObjectId, ref: 'Stock' },           // link to the stock entry
    quantite_commandee: { type: Number, required: true },
    quantite_recue: { type: Number, default: 0 },
    prix_unitaire: { type: Number, default: 0 },
    montant_total: { type: Number, default: 0 },
    date_commande: { type: Date, default: Date.now },
    date_livraison_prevue: { type: Date, required: true },
    date_livraison_reelle: { type: Date },
    statut: {
      type: String,
      enum: ['propose', 'confirme', 'en_cours', 'partiellement_recu', 'recu', 'annule'],
      default: 'propose',
    },
    origine: { type: String, enum: ['CBN', 'manuel'], default: 'CBN' },
    cbn_run_id: { type: String },
    cree_par: { type: String },
    notes: { type: String },
  },
  { timestamps: true }
);

// ─── Pre-save hook: calcul montant_total ─────────────────────────────
ordreAchatSchema.pre('save', function () {
  this.montant_total = this.quantite_commandee * this.prix_unitaire;
});

// ─── Pre-save hook: auto-generate numero ─────────────────────────────
ordreAchatSchema.pre('save', async function () {
  if (!this.numero) {
    const count = await mongoose.model('OrdreAchat').countDocuments();
    this.numero = `OA-${new Date().getFullYear()}-${String(count + 1).padStart(5, '0')}`;
  }
});

// ─── Index pour filtrage rapide ───────────────────────────────────────
ordreAchatSchema.index({ statut: 1, date_livraison_prevue: 1 });

export default mongoose.model('OrdreAchat', ordreAchatSchema);