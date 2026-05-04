import mongoose from 'mongoose';

const operationOFSchema = new mongoose.Schema(
  {
    ordre: { type: Number, required: true },
    libelle: { type: String, required: true },
    ressource: { type: mongoose.Schema.Types.ObjectId, ref: 'Ressource' },
    temps_prevu: { type: Number, default: 0 },
    temps_realise: { type: Number, default: 0 },
    date_debut_prevue: { type: Date },
    date_fin_prevue: { type: Date },
    date_debut_reelle: { type: Date },
    date_fin_reelle: { type: Date },
    statut: {
      type: String,
      enum: ['attente', 'en_cours', 'terminee', 'bloquee'],
      default: 'attente',
    },
    quantite_realisee: { type: Number, default: 0 },
    quantite_rebut: { type: Number, default: 0 },
  },
  { _id: true }
);

const ordreFabricationSchema = new mongoose.Schema(
  {
    numero: { type: String, unique: true },
    article: { type: mongoose.Schema.Types.ObjectId, ref: 'Article', required: true },
    quantite_lancee: { type: Number, required: true },
    quantite_realisee: { type: Number, default: 0 },
    quantite_rebut: { type: Number, default: 0 },
    date_lancement: { type: Date, required: true },
    date_fin_prevue: { type: Date, required: true },
    date_fin_reelle: { type: Date },
    statut: {
      type: String,
      enum: ['planifie', 'lance', 'en_cours', 'termine', 'annule'],
      default: 'planifie',
    },
    priorite: { type: Number, default: 5, min: 1, max: 10 },
    origine: { type: String, enum: ['CBN', 'manuel'], default: 'CBN' },
    cbn_run_id: { type: String },
    commande_ref: { type: mongoose.Schema.Types.ObjectId, ref: 'Commande' },
    operations: [operationOFSchema],
    cout_prevu: { type: Number, default: 0 },
    cout_realise: { type: Number, default: 0 },
    cree_par: { type: String },
    notes: { type: String },
  },
  { timestamps: true }
);

// Virtual: taux d'avancement
ordreFabricationSchema.virtual('taux_avancement').get(function () {
  if (!this.quantite_lancee) return 0;
  return Math.round((this.quantite_realisee / this.quantite_lancee) * 100);
});

// Auto-numero + capture isNew before Mongoose clears it
ordreFabricationSchema.pre('save', async function () {
  this._wasNew = this.isNew;
  if (!this.numero) {
    const count = await mongoose.model('OrdreFabrication').countDocuments();
    this.numero = `OF-${new Date().getFullYear()}-${String(count + 1).padStart(5, '0')}`;
  }
});

// Post-save hook: generate OA only when OF is first created, never on status updates
ordreFabricationSchema.post('save', async function () {
  if (!this._wasNew) return;
  try {
    const { generateOAForOF } = await import('../services/mrpServices.js');
    const oas = await generateOAForOF(this._id);
    if (oas && oas.length > 0) {
      console.log(`✅ ${oas.length} OA créé(s) automatiquement pour OF ${this.numero}`);
    } else {
      console.log(`📦 Stock suffisant pour OF ${this.numero}, aucun OA nécessaire`);
    }
  } catch (err) {
    console.error('Erreur génération OA automatique:', err.message);
  }
});

ordreFabricationSchema.index({ statut: 1, date_lancement: 1 });

export default mongoose.model('OrdreFabrication', ordreFabricationSchema);