import mongoose from 'mongoose';

// Workout schema with auto-incrementing numeric id, name, and selected user emails
const WorkoutSchema = mongoose.Schema({
  id: { type: Number, required: true, unique: true },
  name: { type: String, required: true, trim: true },
  selectedBy: { type: [String], default: [] }
});

const WorkoutModel = mongoose.model('Workouts', WorkoutSchema, 'Workouts');
export default WorkoutModel;
