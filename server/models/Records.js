import mongoose from 'mongoose';

const ONE_DAY = 24 * 60 * 60 * 1000;

// Records: one saved set of body measurements.
// The member sends the inputs; bmi, calories and steps are calculated by the server (calculations.js).
const RecordSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'Users', required: [true, 'Member is required'], index: true },
  date: {
    type: Date,
    required: [true, 'Date is required'],
    default: Date.now,
    // One day of slack: a date picker's "YYYY-MM-DD" is read as midnight UTC, and Oman is UTC+4
    validate: { validator: (value) => value <= Date.now() + ONE_DAY, message: 'Date cannot be in the future' }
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

  // Calculated by the server, never taken from the request
  bmi: Number,
  calories: Number,
  steps: Number
}, {
  timestamps: true
});

const RecordModel = mongoose.model('Records', RecordSchema, 'Records');
export default RecordModel;
