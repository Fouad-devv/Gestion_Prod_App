import mongoose from 'mongoose';

const ecritureComptableSchema = new mongoose.Schema(
  {
    numero: { type: String, unique: true },
    date_ecriture: { type: Date, default: Date.now },
    type: {
      type: String,
      enum: ['entree_stock', 'sortie_stock', 'vente', 'achat', 'ajustement'],
      required: true,
    },
    source: {
      type: String,
      enum: ['reception', 'livraison', 'OF', 'inventaire', 'manuel'],
      required: true,
    },
    source_ref: { type: String }, // ex: "REC-2024-00001"
    article: { type: mongoose.Schema.Types.ObjectId, ref: 'Article' },
    quantite: { type: Number },
    montant_debit: { type: Number, default: 0 },
    montant_credit: { type: Number, default: 0 },
    compte_debit: { type: String },  // ex: "3101" (stocks MP)
    compte_credit: { type: String }, // ex: "4011" (fournisseurs)
    libelle: { type: String, required: true },
    cree_par: { type: String },
    valide: { type: Boolean, default: false },
  },
  { timestamps: true }
);

ecritureComptableSchema.pre('save', async function () {
  if (!this.numero) {
    const count = await mongoose.model('EcritureComptable').countDocuments();
    this.numero = `ECR-${new Date().getFullYear()}-${String(count + 1).padStart(6, '0')}`;
  }
});

ecritureComptableSchema.index({ date_ecriture: -1, type: 1 });

export default mongoose.model('EcritureComptable', ecritureComptableSchema);