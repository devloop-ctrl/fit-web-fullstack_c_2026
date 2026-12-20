import mongoose from 'mongoose';

// T-shirt product sold in the store
const TshirtSchema = mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    image: { type: String, required: true, trim: true }
  },
  { timestamps: false, versionKey: false }
);

const TshirtModel = mongoose.model('Tshirts', TshirtSchema, 'tshirts');
export default TshirtModel;
