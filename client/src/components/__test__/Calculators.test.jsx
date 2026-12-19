import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import axios from 'axios';
import userReducer from '../../features/UserSlice';
import fitnessReducer from '../../features/FitnessSlice';
import storeReducer from '../../features/StoreSlice';
import Calculators from '../Calculators';

const today = new Date().toISOString().split('T')[0];

const sampleRecord = {
  _id: 'rec-1',
  date: today,
  height: 175,
  weight: 70,
  age: 26,
  gender: 'male',
  goal: 'maintain',
  activity: 'moderate',
  fatLossFocus: false,
  bmi: 22.9,
  calories: 2336,
  steps: 10000
};

const renderCalculators = (records = [sampleRecord]) => {
  vi.spyOn(axios, 'get').mockResolvedValue({ data: records });
  const testStore = configureStore({
    reducer: { user: userReducer, fitness: fitnessReducer, store: storeReducer },
    preloadedState: {
      user: {
        user: { _id: '65f000000000000000000002', username: 'member1', email: 'member@example.com', role: 'Member' },
        users: [],
        isLoading: false,
        isSuccess: false,
        isError: false,
        isSaving: false,
        message: ''
      },
      fitness: {
        records,
        isLoading: false,
        isSaving: false,
        isSuccess: true,
        isError: false,
        message: ''
      }
    }
  });
  return render(
    <Provider store={testStore}>
      <MemoryRouter>
        <Calculators />
      </MemoryRouter>
    </Provider>
  );
};

describe('Calculators', () => {
  // Checks that server-calculated BMI, calories, and steps from Redux store render in cards and history; fails if store data is ignored
  it('renders server-calculated BMI, calories, and steps from the Redux store', async () => {
    renderCalculators();
    await waitFor(() => expect(screen.getByTestId('bmi-value')).toHaveTextContent('22.9'));
    expect(screen.getByTestId('calories-value')).toHaveTextContent('2336 kcal');
    expect(screen.getByTestId('steps-value')).toHaveTextContent('10000 steps');
    expect(screen.getByText('175 cm / 70 kg')).toBeInTheDocument();
  });

  // Checks that clicking Save Record rejects duplicate inputs on the same date; fails if duplicate validation is missing
  it('shows a duplicate error when saving identical measurements for the same date', async () => {
    renderCalculators();
    await waitFor(() => expect(screen.getByTestId('bmi-value')).toHaveTextContent('22.9'));
    fireEvent.click(screen.getByTestId('save-calculators'));
    expect(screen.getByText(/duplicate entry is not allowed/i)).toBeInTheDocument();
  });
});
