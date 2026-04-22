import mongoose from 'mongoose';

const ligneCommandeSchema = new mongoose.Schema(
  {
    article: { type: mongoose.Schema.Types.ObjectId, ref: 'Article', required: true },
    quantite: { type: Number, required: true, min: 1 },
    quantite_livree: { type: Number, default: 0 },
    prix_unitaire: { type: Number, default: 0 },
    date_livraison_souhaitee: { type: Date },
    date_livraison_confirmee: { type: Date },
    statut_ligne: {
      type: String,
      enum: ['en_attente', 'partiellement_livre', 'livre', 'annule'],
      default: 'en_attente',
    },
  },
  { _id: true }
);

const commandeSchema = new mongoose.Schema(
  {
    numero: { type: String, unique: true },
    client: {
      nom: { type: String, required: true },
      code: { type: String },
      contact: { type: String },
    },
    date_commande: { type: Date, default: Date.now },
    date_livraison_souhaitee: { type: Date },
    lignes: [ligneCommandeSchema],
    statut: {
      type: String,
      enum: ['brouillon', 'confirmee', 'en_cours', 'livree', 'annulee'],
      default: 'brouillon',
    },
    montant_total: { type: Number, default: 0 },
    notes: { type: String },
    cree_par: { type: String },
  },
  { timestamps: true }
);

// auto-calc montant_total
commandeSchema.pre('save', function () {
  this.montant_total = this.lignes.reduce(
    (sum, l) => sum + l.quantite * l.prix_unitaire,
    0
  );
});

// auto-generate numero
commandeSchema.pre('save', async function () {
  if (!this.numero) {
    const count = await mongoose.model('Commande').countDocuments();
    this.numero = `CMD-${new Date().getFullYear()}-${String(count + 1).padStart(5, '0')}`;
  }
});

export default mongoose.model('Commande', commandeSchema);