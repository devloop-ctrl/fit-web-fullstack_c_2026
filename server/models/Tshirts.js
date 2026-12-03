import mongoose from 'mongoose';

// Tshirts: training shirts sold in the store
const TshirtSchema = new mongoose.Schema({
  title: { type: String, required: true },
  price: { type: Number, required: true, default: 0 },
  stock: { type: Number, required: true, default: 0 },
  color: { type: String, default: 'Black' },
  image: { type: String, default: '' },
  desc: { type: String, default: '' }
}, {
  timestamps: true
});

const TshirtModel = mongoose.model('Tshirts', TshirtSchema, 'Tshirts');
export default TshirtModel;
