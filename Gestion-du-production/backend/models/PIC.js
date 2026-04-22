import mongoose from 'mongoose';

const periodeSchema = new mongoose.Schema(
  {
    annee: { type: Number, required: true },
    mois: { type: Number, required: true, min: 1, max: 12 },
    prevision_ventes: { type: Number, default: 0 },
    prevision_production: { type: Number, default: 0 },
    stock_cible: { type: Number, default: 0 },
    realise_ventes: { type: Number, default: 0 },
    realise_production: { type: Number, default: 0 },
  },
  { _id: false }
);

const picSchema = new mongoose.Schema(
  {
    article: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Article',
      required: true,
    },
    annee: { type: Number, required: true },
    periodes: [periodeSchema], // 12 mois
    cree_par: { type: String }, // keycloak userId
    valide: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Unique par article + annee
picSchema.index({ article: 1, annee: 1 }, { unique: true });

export default mongoose.model('PIC', picSchema);