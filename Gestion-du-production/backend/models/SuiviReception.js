import mongoose from 'mongoose';

// ─── Suivi de fabrication (S8/S9) ─────────────────────────────────────────
const suiviFabricationSchema = new mongoose.Schema(
  {
    of: { type: mongoose.Schema.Types.ObjectId, ref: 'OrdreFabrication', required: true },
    operateur: { type: String },
    date_saisie: { type: Date, default: Date.now },
    quantite_realisee: { type: Number, required: true },
    quantite_rebut: { type: Number, default: 0 },
    observations: { type: String },
    cree_par: { type: String },
  },
  { timestamps: true }
);

suiviFabricationSchema.index({ of: 1 });

// ─── Réception (lié aux OA) ────────────────────────────────────────────────
const receptionSchema = new mongoose.Schema(
  {
    numero: { type: String, unique: true },
    ordre_achat: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'OrdreAchat',
      required: true,
    },
    article: { type: mongoose.Schema.Types.ObjectId, ref: 'Article', required: true },
    quantite_attendue: { type: Number, required: true },
    quantite_recue: { type: Number, required: true },
    quantite_acceptee: { type: Number },
    quantite_refusee: { type: Number, default: 0 },
    date_reception: { type: Date, default: Date.now },
    lot: { type: String },
    controle_qualite: {
      statut: { type: String, enum: ['en_attente', 'accepte', 'refuse', 'partiel'], default: 'en_attente' },
      controle_par: { type: String },
      date_controle: { type: Date },
      observations: { type: String },
    },
    cree_par: { type: String },
    notes: { type: String },
  },
  { timestamps: true }
);

// auto-numero
receptionSchema.pre('save', async function () {
  if (!this.numero) {
    const count = await mongoose.model('Reception').countDocuments();
    this.numero = `REC-${new Date().getFullYear()}-${String(count + 1).padStart(5, '0')}`;
  }
  if (this.quantite_acceptee === undefined) {
    this.quantite_acceptee = this.quantite_recue;
  }
});

// ─── Livraison (lié aux commandes) ────────────────────────────────────────
const livraisonSchema = new mongoose.Schema(
  {
    numero: { type: String, unique: true },
    commande: { type: mongoose.Schema.Types.ObjectId, ref: 'Commande', required: true },
    lignes: [
      {
        ligne_commande_id: { type: mongoose.Schema.Types.ObjectId },
        article: { type: mongoose.Schema.Types.ObjectId, ref: 'Article' },
        quantite_livree: { type: Number, required: true },
      },
    ],
    date_livraison: { type: Date, default: Date.now },
    transporteur: { type: String },
    numero_suivi: { type: String },
    statut: {
      type: String,
      enum: ['prepare', 'expedie', 'livre', 'retourne'],
      default: 'prepare',
    },
    cree_par: { type: String },
  },
  { timestamps: true }
);

livraisonSchema.pre('save', async function () {
  if (!this.numero) {
    const count = await mongoose.model('Livraison').countDocuments();
    this.numero = `LIV-${new Date().getFullYear()}-${String(count + 1).padStart(5, '0')}`;
  }
});

export const SuiviFabrication = mongoose.model('SuiviFabrication', suiviFabricationSchema);
export const Reception = mongoose.model('Reception', receptionSchema);
export const Livraison = mongoose.model('Livraison', livraisonSchema);