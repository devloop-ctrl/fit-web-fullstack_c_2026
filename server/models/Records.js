import mongoose from 'mongoose';

// Body measurement record; BMI, calories, and steps are calculated on the server
const RecordSchema = mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'Users', required: true },
  date: { type: Date, required: true, default: Date.now },
  height: { type: Number, required: true, min: 50, max: 250 },
  weight: { type: Number, required: true, min: 20, max: 300 },
  goal: { type: String, default: 'lose', enum: ['lose', 'gain', 'maintain'] },
  fatLossFocus: { type: Boolean, default: false },
  bmi: { type: Number, default: 0 },
  calories: { type: Number, default: 0 },
  steps: { type: Number, default: 0 }
}, { timestamps: true });

const RecordModel = mongoose.model('Records', RecordSchema, 'records');
export default RecordModel;
