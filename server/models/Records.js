import mongoose from 'mongoose';

// Body measurement record linked to a user via userId and email
const RecordSchema = mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'Users', required: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    height: { type: Number, required: true, min: 50, max: 250 },
    weight: { type: Number, required: true, min: 20, max: 300 },
    goal: { type: String, default: 'lose', enum: ['lose', 'gain'] },
    healthProblem: { type: Boolean, default: false },
    bmi: { type: Number, required: true },
    calories: { type: Number, required: true },
    steps: { type: Number, required: true },
    date: { type: Date, required: true, default: Date.now }
  },
  { timestamps: false, versionKey: false }
);

const RecordModel = mongoose.model('Records', RecordSchema, 'records');
export default RecordModel;
