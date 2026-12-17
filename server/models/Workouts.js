import mongoose from 'mongoose';

// Workouts: exercise routines shown to members
// _________
// WORKOUTS SCHEMA
// _________
const WorkoutSchema = new mongoose.Schema({
  // Required field: set required: true
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    maxlength: [80, 'Title must be at most 80 characters']
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    enum: { values: ['Upper Body', 'Lower Body', 'Cardio'], message: 'Category must be Upper Body, Lower Body or Cardio' }
  },
  difficulty: {
    type: String,
    required: [true, 'Difficulty is required'],
    enum: { values: ['Easy', 'Medium', 'Hard'], message: 'Difficulty must be Easy, Medium or Hard' }
  },
  durationMins: {
    type: Number,
    required: [true, 'Duration is required'],
    min: [5, 'Duration must be at least 5 minutes'],
    max: [180, 'Duration must be at most 180 minutes'],
    validate: { validator: Number.isInteger, message: 'Duration must be a whole number of minutes' }
  },
  exercises: { type: String, required: [true, 'Exercises are required'], trim: true },
  // Default value: edit default here
  needsEquipment: { type: Boolean, default: false }
}, {
  timestamps: true
});

// Collection name: must match MongoDB
const WorkoutModel = mongoose.model('Workouts', WorkoutSchema, 'workouts');
export default WorkoutModel;
