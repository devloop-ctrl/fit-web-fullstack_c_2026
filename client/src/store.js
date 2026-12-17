import { configureStore } from '@reduxjs/toolkit';
import userReducer from './features/UserSlice';
import fitnessReducer from './features/FitnessSlice';
import storeReducer from './features/StoreSlice';

export const store = configureStore({
  reducer: {
    user: userReducer,
    fitness: fitnessReducer,
    store: storeReducer
  }
});

export default store;
