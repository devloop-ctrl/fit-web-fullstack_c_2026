import mongoose from 'mongoose';

// Records: one saved set of body measurements.
// userId points to the member who owns the record (a link to the Users collection).
const RecordSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'Users', required: true, index: true },
  height: { type: Number, required: true },
  weight: { type: Number, required: true },
  bmi: { type: Number, required: true },
  calories: { type: Number, required: true },
  steps: { type: Number, required: true },
  date: { type: String, default: () => new Date().toISOString().split('T')[0] }
}, {
  timestamps: true
});

const RecordModel = mongoose.model('Records', RecordSchema, 'Records');
export default RecordModel;
