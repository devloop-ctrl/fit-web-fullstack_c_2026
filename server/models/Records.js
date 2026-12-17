import mongoose from 'mongoose';

// _________
// RECORDS SCHEMA
// _________
const RecordSchema = new mongoose.Schema({
  // Required field: set required: true
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'Users', required: [true, 'Member is required'], index: true },
  date: {
    type: Date,
    required: [true, 'Date is required'],
    default: Date.now
  },
  height: {
    type: Number,
    required: [true, 'Height is required'],
    min: [50, 'Height must be at least 50 cm'],
    max: [250, 'Height must be at most 250 cm']
  },
  weight: {
    type: Number,
    required: [true, 'Weight is required'],
    min: [20, 'Weight must be at least 20 kg'],
    max: [300, 'Weight must be at most 300 kg']
  },
  age: {
    type: Number,
    required: [true, 'Age is required'],
    min: [10, 'Age must be at least 10'],
    max: [100, 'Age must be at most 100'],
    validate: { validator: Number.isInteger, message: 'Age must be a whole number' }
  },
  gender: {
    type: String,
    required: [true, 'Gender is required'],
    enum: { values: ['male', 'female'], message: 'Gender must be male or female' }
  },
  // Default value: edit default here
  goal: {
    type: String,
    default: 'maintain',
    enum: { values: ['lose', 'maintain', 'gain'], message: 'Goal must be lose, maintain or gain' }
  },
  activity: {
    type: String,
    default: 'moderate',
    enum: { values: ['low', 'moderate', 'high'], message: 'Activity must be low, moderate or high' }
  },
  fatLossFocus: { type: Boolean, default: false },
  bmi: { type: Number, default: 0 },
  calories: { type: Number, default: 0 },
  steps: { type: Number, default: 0 }
}, {
  timestamps: true
});

// Collection name: must match MongoDB
const RecordModel = mongoose.model('Records', RecordSchema, 'records');
export default RecordModel;
