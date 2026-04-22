import mongoose from 'mongoose';

const semainePDPSchema = new mongoose.Schema(
  {
    annee: { type: Number, required: true },
    semaine: { type: Number, required: true, min: 1, max: 53 },
    besoin_brut: { type: Number, default: 0 },
    stock_disponible: { type: Number, default: 0 },
    besoin_net: { type: Number, default: 0 },
    quantite_planifiee: { type: Number, default: 0 },
    stock_projete: { type: Number, default: 0 },
    ferme: { type: Boolean, default: false }, // semaine figée (non modifiable par CBN)
  },
  { _id: false }
);

const pdpSchema = new mongoose.Schema(
  {
    article: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Article',
      required: true,
    },
    annee: { type: Number, required: true },
    horizon_semaines: { type: Number, default: 12 },
    semaines: [semainePDPSchema],
    cree_par: { type: String },
    valide: { type: Boolean, default: false },
  },
  { timestamps: true }
);

pdpSchema.index({ article: 1, annee: 1 }, { unique: true });

export default mongoose.model('PDP', pdpSchema);