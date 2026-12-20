import mongoose from 'mongoose';

// Workout schema storing workout name and emails of users who selected it
const WorkoutSchema = mongoose.Schema({
  name: { type: String, required: true, trim: true },
  selectedBy: { type: [String], default: [] },
  createdAt: { type: Date, default: Date.now }
});

const WorkoutModel = mongoose.model('Workouts', WorkoutSchema, 'Workouts');
export default WorkoutModel;
