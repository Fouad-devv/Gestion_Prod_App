/**
 * SEED SCRIPT — Nomenclature & Gamme pour Jante-17-N
 * ────────────────────────────────────────────────────
 * Usage:  node seed.js
 * Prérequis: Articles et Ressources déjà dans la DB
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

// ── Minimal inline schemas ───────────────────────────────
const articleSchema = new mongoose.Schema({ code: String }, { strict: false });
const ressourceSchema = new mongoose.Schema({ code: String }, { strict: false });

const composantSchema = new mongoose.Schema({
  article: { type: mongoose.Schema.Types.ObjectId, ref: 'Article' },
  quantite: Number,
  unite: { type: String, default: 'U' },
  niveau: { type: Number, default: 1 },
  taux_rebut: { type: Number, default: 0 },
}, { _id: false });

const nomenclatureSchema = new mongoose.Schema({
  article_parent: { type: mongoose.Schema.Types.ObjectId, ref: 'Article', required: true, unique: true },
  version: { type: String, default: '1.0' },
  date_application: { type: Date, default: Date.now },
  composants: [composantSchema],
  actif: { type: Boolean, default: true },
}, { timestamps: true });

const operationSchema = new mongoose.Schema({
  ordre: Number,
  libelle: String,
  ressource: { type: mongoose.Schema.Types.ObjectId, ref: 'Ressource' },
  temps_preparation: { type: Number, default: 0 },
  temps_unitaire: Number,
  temps_attente: { type: Number, default: 0 },
}, { _id: false });

const gammeSchema = new mongoose.Schema({
  article: { type: mongoose.Schema.Types.ObjectId, ref: 'Article', required: true, unique: true },
  version: { type: String, default: '1.0' },
  operations: [operationSchema],
  actif: { type: Boolean, default: true },
}, { timestamps: true });

// ── Models ─────────────────────────────────────────────
const Article      = mongoose.models.Article     || mongoose.model('Article', articleSchema);
const Ressource    = mongoose.models.Ressource   || mongoose.model('Ressource', ressourceSchema);
const Nomenclature = mongoose.models.Nomenclature|| mongoose.model('Nomenclature', nomenclatureSchema);
const Gamme        = mongoose.models.Gamme       || mongoose.model('Gamme', gammeSchema);

// ── Helpers ───────────────────────────────────────────
const getArticle = async (code) => {
  const a = await Article.findOne({ code });
  if (!a) throw new Error(`❌ Article introuvable: ${code}`);
  return a;
};
const getRessource = async (code) => {
  const r = await Ressource.findOne({ code });
  if (!r) throw new Error(`❌ Ressource introuvable: ${code}`);
  return r;
};

// ════════════════════════════════════════════════════
async function seed() {
  await mongoose.connect(process.env.DATABASE_URI || 'mongodb://localhost:27017/gestion_production');
  console.log('✅ MongoDB connecté\n');

  // ── Articles ───────────────────────────────────────
  const [
    MP_ALU, MP_VAL, MP_ENJ, MP_PEI,
    SF_FOND, SF_TT, SF_USI, SF_EQ, SF_PEI,
    PF_JAN
  ] = await Promise.all([
    getArticle('MP-ALU-01'),
    getArticle('MP-VAL-01'),
    getArticle('MP-ENJ-01'),
    getArticle('MP-PEI-01'),
    getArticle('SF-FOND-01'),
    getArticle('SF-TT-01'),
    getArticle('SF-USI-01'),
    getArticle('SF-EQ-01'),
    getArticle('SF-PEI-01'),
    getArticle('PF-JAN-17-N'),
  ]);
  console.log('✅ Articles récupérés');

  // ── Ressources ────────────────────────────────────
  const [
    PRESSE, FOUR, CNC_01,
    EQUIL, CABIN, CTRL,
    OP_FOND, OP_CNC, OP_QUAL
  ] = await Promise.all([
    getRessource('PRESSE-01'),
    getRessource('FOUR-01'),
    getRessource('CNC-01'),
    getRessource('EQUIL-01'),
    getRessource('CABIN-01'),
    getRessource('CTRL-01'),
    getRessource('OP-FOND'),
    getRessource('OP-CNC'),
    getRessource('OP-QUAL'),
  ]);
  console.log('✅ Ressources récupérées\n');

  // ════════════════════════════════════════════════════
  // NOMENCLATURES
  const nomenclatures = [

    { article_parent: SF_FOND._id,
      composants: [ { article: MP_ALU._id, quantite: 8.5, unite: 'KG', niveau: 1, taux_rebut: 3 } ]
    },

    { article_parent: SF_TT._id,
      composants: [ { article: SF_FOND._id, quantite: 1, unite: 'U', niveau: 1, taux_rebut: 1 } ]
    },

    { article_parent: SF_USI._id,
      composants: [ { article: SF_TT._id, quantite: 1, unite: 'U', niveau: 1, taux_rebut: 1 } ]
    },

    { article_parent: SF_EQ._id,
      composants: [
        { article: SF_USI._id, quantite: 1, unite: 'U', niveau: 1, taux_rebut: 0 },
        { article: MP_VAL._id, quantite: 1, unite: 'U', niveau: 1, taux_rebut: 0 },
      ]
    },

    { article_parent: SF_PEI._id,
      composants: [
        { article: SF_EQ._id,  quantite: 1, unite: 'U', niveau: 1, taux_rebut: 0 },
        { article: MP_PEI._id, quantite: 0.15, unite: 'L', niveau: 1, taux_rebut: 5 },
      ]
    },

    { article_parent: PF_JAN._id,
      composants: [
        { article: SF_PEI._id, quantite: 1, unite: 'U', niveau: 1, taux_rebut: 0 },
        { article: MP_ENJ._id, quantite: 1, unite: 'U', niveau: 1, taux_rebut: 0 },
      ]
    },

  ];

  for (const data of nomenclatures) {
    const exists = await Nomenclature.findOne({ article_parent: data.article_parent });
    if (exists) {
      console.log(`⚠️  Nomenclature déjà existante pour article ${data.article_parent} — ignorée`);
      continue;
    }
    await Nomenclature.create(data);
    console.log(`✅ Nomenclature créée pour article ${data.article_parent}`);
  }

  // ════════════════════════════════════════════════════
  // GAMMES
  const gammes = [

    { article: SF_FOND._id,
      operations: [
        { ordre: 10, libelle: 'Préparation moule et charge aluminium', ressource: OP_FOND._id,  temps_preparation: 0.5,  temps_unitaire: 0.10, temps_attente: 0 },
        { ordre: 20, libelle: 'Coulée basse pression',                 ressource: PRESSE._id,   temps_preparation: 0.25, temps_unitaire: 0.25, temps_attente: 0.5 },
        { ordre: 30, libelle: 'Démoulage et ébarbage',                 ressource: OP_FOND._id,  temps_preparation: 0,    temps_unitaire: 0.15, temps_attente: 0 },
      ],
    },

    { article: SF_TT._id,
      operations: [
        { ordre: 10, libelle: 'Mise en four — montée en température',  ressource: FOUR._id, temps_preparation: 0.25, temps_unitaire: 4.0, temps_attente: 0 },
        { ordre: 20, libelle: 'Trempe et vieillissement artificiel',   ressource: FOUR._id, temps_preparation: 0,    temps_unitaire: 4.0, temps_attente: 1.0 },
      ],
    },

    { article: SF_USI._id,
      operations: [
        { ordre: 10, libelle: 'Bridage et centrage', ressource: OP_CNC._id, temps_preparation: 0.25, temps_unitaire: 0.10, temps_attente: 0 },
        { ordre: 20, libelle: 'Tournage face avant — CNC-01', ressource: CNC_01._id, temps_preparation: 0.5, temps_unitaire: 0.40, temps_attente: 0 },
        { ordre: 30, libelle: 'Tournage face arrière — CNC-01', ressource: CNC_01._id, temps_preparation: 0.25, temps_unitaire: 0.35, temps_attente: 0 },
        { ordre: 40, libelle: 'Perçage trous de fixation', ressource: CNC_01._id, temps_preparation: 0.25, temps_unitaire: 0.20, temps_attente: 0 },
        { ordre: 50, libelle: 'Contrôle dimensionnel', ressource: CTRL._id, temps_preparation: 0, temps_unitaire: 0.15, temps_attente: 0 },
      ],
    },

    { article: SF_EQ._id,
      operations: [
        { ordre: 10, libelle: 'Montage valve tubeless TR413', ressource: OP_FOND._id, temps_preparation: 0, temps_unitaire: 0.05, temps_attente: 0 },
        { ordre: 20, libelle: 'Équilibrage dynamique', ressource: EQUIL._id, temps_preparation: 0.10, temps_unitaire: 0.10, temps_attente: 0 },
        { ordre: 30, libelle: 'Contrôle balourd et validation', ressource: OP_QUAL._id, temps_preparation: 0, temps_unitaire: 0.10, temps_attente: 0 },
      ],
    },

    { article: SF_PEI._id,
      operations: [
        { ordre: 10, libelle: 'Dégraissage et préparation surface', ressource: OP_FOND._id, temps_preparation: 0.25, temps_unitaire: 0.15, temps_attente: 0 },
        { ordre: 20, libelle: 'Application peinture époxy noire', ressource: CABIN._id, temps_preparation: 0.5, temps_unitaire: 0.20, temps_attente: 0 },
        { ordre: 30, libelle: 'Cuisson et polymérisation', ressource: CABIN._id, temps_preparation: 0, temps_unitaire: 1.0, temps_attente: 0.5 },
        { ordre: 40, libelle: 'Contrôle aspect peinture', ressource: OP_QUAL._id, temps_preparation: 0, temps_unitaire: 0.10, temps_attente: 0 },
      ],
    },

    { article: PF_JAN._id,
      operations: [
        { ordre: 10, libelle: 'Montage enjoliveur central logo', ressource: OP_FOND._id, temps_preparation: 0, temps_unitaire: 0.05, temps_attente: 0 },
        { ordre: 20, libelle: 'Contrôle qualité final (dimensionnel)', ressource: CTRL._id, temps_preparation: 0.10, temps_unitaire: 0.20, temps_attente: 0 },
        { ordre: 30, libelle: 'Contrôle qualité final (aspect)', ressource: OP_QUAL._id, temps_preparation: 0, temps_unitaire: 0.15, temps_attente: 0 },
        { ordre: 40, libelle: 'Étiquetage et conditionnement', ressource: OP_FOND._id, temps_preparation: 0, temps_unitaire: 0.05, temps_attente: 0 },
      ],
    },

  ];

  for (const data of gammes) {
    const exists = await Gamme.findOne({ article: data.article });
    if (exists) {
      console.log(`⚠️  Gamme déjà existante pour article ${data.article} — ignorée`);
      continue;
    }
    await Gamme.create(data);
    console.log(`✅ Gamme créée pour article ${data.article}`);
  }

  console.log('\n🎉 Seed terminé avec succès !');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('💥 Erreur seed:', err.message);
  process.exit(1);
});