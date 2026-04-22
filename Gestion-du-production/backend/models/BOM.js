// models/BOM.js
import mongoose from 'mongoose';

const bomSchema = new mongoose.Schema({
  pf: { type: mongoose.Schema.Types.ObjectId, ref: 'Article', required: true },        // Finished Product
  component: { type: mongoose.Schema.Types.ObjectId, ref: 'Article', required: true }, // Raw Material
  quantite_par_pf: { type: Number, required: true },                                   // Qty needed per PF
  unite: { type: String, required: true },
});

export default mongoose.model('BOM', bomSchema);