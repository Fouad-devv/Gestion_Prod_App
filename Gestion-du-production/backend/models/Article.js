import mongoose from 'mongoose';
import { Stock } from './Stock.js';

const articleSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    libelle: { type: String, required: true, trim: true },
    type: { type: String, enum: ['MP', 'SF', 'PF'], required: true },
    unite: { type: String, required: true, default: 'U' },
    delai_approvisionnement: { type: Number, default: 0 },
    stock_securite: { type: Number, default: 0 },
    stock_minimum: { type: Number, default: 0 },
    lot_minimum: { type: Number, default: 1 },
    cout_unitaire: { type: Number, default: 0 },
    fournisseur_principal: { type: String, default: '' },
    actif: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// ← Auto-create stock entry when article is created
articleSchema.post('save', async function () {
  try {
    const exists = await Stock.findOne({ article: this._id });
    if (!exists) {
      await Stock.create({
        article: this._id,
        quantite_disponible: 0,
        quantite_reservee: 0,
        quantite_en_commande: 0,
        emplacement: 'MAGASIN',
        valeur_stock: 0,
      });
      console.log(`✅ Stock auto-créé pour ${this.code}`);
    }
  } catch (err) {
    console.error('❌ Stock auto-creation failed:', err.message);
  }
});

export default mongoose.model('Article', articleSchema);