import mongoose from 'mongoose';

// Workouts: exercise routines shown to members
const WorkoutSchema = new mongoose.Schema({
  title: { type: String, required: true },
  category: { type: String, required: true, enum: ['Upper Body', 'Lower Body', 'Cardio'] },
  difficulty: { type: String, required: true, enum: ['Easy', 'Medium', 'Hard'] },
  duration: { type: String, default: '45 mins' },
  exercises: { type: String, required: true }
}, {
  timestamps: true
});

const WorkoutModel = mongoose.model('Workouts', WorkoutSchema, 'Workouts');
export default WorkoutModel;
