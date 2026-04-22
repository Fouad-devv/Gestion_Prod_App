import mongoose from 'mongoose';

const operationSchema = new mongoose.Schema(
  {
    ordre: { type: Number, required: true },
    libelle: { type: String, required: true },
    ressource: { type: mongoose.Schema.Types.ObjectId, ref: 'Ressource', required: true },
    temps_preparation: { type: Number, default: 0 }, // en heures
    temps_unitaire: { type: Number, required: true }, // en heures/unité
    temps_attente: { type: Number, default: 0 },      // en heures entre ops
  },
  { _id: false }
);

const gammeSchema = new mongoose.Schema(
  {
    article: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Article',
      required: true,
      unique: true,
    },
    version: { type: String, default: '1.0' },
    operations: [operationSchema],
    actif: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('Gamme', gammeSchema);