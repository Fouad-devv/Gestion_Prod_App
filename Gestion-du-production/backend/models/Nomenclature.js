import mongoose from 'mongoose';

const composantSchema = new mongoose.Schema(
  {
    article: { type: mongoose.Schema.Types.ObjectId, ref: 'Article', required: true },
    quantite: { type: Number, required: true, min: 0 },
    unite: { type: String, default: 'U' },
    niveau: { type: Number, default: 1 }, // niveau dans l'arbre BOM
    taux_rebut: { type: Number, default: 0 }, // % de rebut
  },
  { _id: false }
);

const nomenclatureSchema = new mongoose.Schema(
  {
    article_parent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Article',
      required: true,
      unique: true,
    },
    version: { type: String, default: '1.0' },
    date_application: { type: Date, default: Date.now },
    composants: [composantSchema],
    actif: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('Nomenclature', nomenclatureSchema);