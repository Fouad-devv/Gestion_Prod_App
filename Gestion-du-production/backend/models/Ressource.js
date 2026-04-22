import mongoose from 'mongoose';

const ressourceSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    libelle: { type: String, required: true, trim: true },
    type: { type: String, enum: ['machine', 'poste', 'main_oeuvre'], default: 'poste' },
    capacite_journaliere: { type: Number, required: true }, // en heures
    capacite_hebdomadaire: { type: Number },                // calculé ou saisi
    taux_utilisation: { type: Number, default: 100 },       // %
    cout_heure: { type: Number, default: 0 },
    actif: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// auto-calc capacite_hebdomadaire
ressourceSchema.pre('save', function () {
  if (!this.capacite_hebdomadaire) {
    this.capacite_hebdomadaire = this.capacite_journaliere * 5;
  }
});

export default mongoose.model('Ressource', ressourceSchema);