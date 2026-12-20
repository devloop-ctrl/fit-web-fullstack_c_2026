import mongoose from 'mongoose';

// Workout schema using MongoDB _id, workout title, and selected member emails
const WorkoutSchema = mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    selectedBy: { type: [String], default: [] }
  },
  { timestamps: false, versionKey: false }
);

const WorkoutModel = mongoose.model('Workouts', WorkoutSchema, 'Workouts');
export default WorkoutModel;
