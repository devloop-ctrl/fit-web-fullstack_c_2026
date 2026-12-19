import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import userReducer from '../../features/UserSlice';
import fitnessReducer from '../../features/FitnessSlice';
import storeReducer from '../../features/StoreSlice';
import Calculators from '../Calculators';

const renderCalculators = () => {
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
  // Checks that 180 cm and 81 kg give BMI 25 (Overweight); it fails if the BMI formula is wrong
  it('calculates the BMI and status from height and weight', () => {
    renderCalculators();
    fireEvent.change(screen.getByLabelText(/height \(cm\)/i), { target: { value: '180' } });
    fireEvent.change(screen.getByLabelText(/weight \(kg\)/i), { target: { value: '81' } });

    expect(screen.getByTestId('bmi-value')).toHaveTextContent('25');
    expect(screen.getByTestId('bmi-status')).toHaveTextContent('Overweight');
  });

  // Checks that the dropdown and checkbox change the step target; it fails if the +2000 bonus is missing
  it('updates the step target for high activity and fat loss focus', () => {
    renderCalculators();
    fireEvent.change(screen.getByLabelText(/activity level/i), { target: { value: 'high' } });
    expect(screen.getByTestId('steps-value')).toHaveTextContent('13000 steps');

    fireEvent.click(screen.getByLabelText(/my focus is fat loss/i));
    expect(screen.getByTestId('steps-value')).toHaveTextContent('15000 steps');
  });
});
