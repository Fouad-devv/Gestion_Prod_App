import mongoose from 'mongoose';

const besoinSemaineSchema = new mongoose.Schema(
  {
    annee: { type: Number },
    semaine: { type: Number },
    besoin_brut: { type: Number, default: 0 },
    stock_disponible_debut: { type: Number, default: 0 },
    besoin_net: { type: Number, default: 0 },
    quantite_lancee: { type: Number, default: 0 }, // OF ou OA déjà existants
    solde: { type: Number, default: 0 },
    type_ordre: { type: String, enum: ['OF', 'OA', 'aucun'], default: 'aucun' },
    quantite_proposee: { type: Number, default: 0 },
    date_lancement_prev: { type: Date },
    valide: { type: Boolean, default: false }, // proposition acceptée ?
  },
  { _id: false }
);

const cbnResultatSchema = new mongoose.Schema(
  {
    run_id: { type: String, required: true }, // ID unique du calcul CBN
    article: { type: mongoose.Schema.Types.ObjectId, ref: 'Article', required: true },
    niveau_nomenclature: { type: Number, default: 0 },
    semaines: [besoinSemaineSchema],
    // propositions générées
    of_proposes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'OrdreFabrication' }],
    oa_proposes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'OrdreAchat' }],
  },
  { timestamps: true }
);

cbnResultatSchema.index({ run_id: 1, article: 1 });

// ─── Log de lancement CBN ──────────────────────────────────────────────────
const cbnRunSchema = new mongoose.Schema(
  {
    run_id: { type: String, required: true, unique: true },
    date_lancement: { type: Date, default: Date.now },
    lance_par: { type: String },
    statut: {
      type: String,
      enum: ['en_cours', 'termine', 'erreur'],
      default: 'en_cours',
    },
    articles_traites: { type: Number, default: 0 },
    of_generes: { type: Number, default: 0 },
    oa_generes: { type: Number, default: 0 },
    erreur_message: { type: String },
    duree_ms: { type: Number },
  },
  { timestamps: true }
);

export const CBNResultat = mongoose.model('CBNResultat', cbnResultatSchema);
export const CBNRun = mongoose.model('CBNRun', cbnRunSchema);