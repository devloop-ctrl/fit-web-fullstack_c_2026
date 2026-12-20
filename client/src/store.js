import { configureStore } from '@reduxjs/toolkit';
import userReducer from './features/UserSlice';
import fitnessReducer from './features/FitnessSlice';
import storeReducer from './features/StoreSlice';
import workoutReducer from './features/WorkoutSlice';

export const store = configureStore({
  reducer: {
    user: userReducer,
    fitness: fitnessReducer,
    store: storeReducer,
    workout: workoutReducer
  }
});

export default store;
