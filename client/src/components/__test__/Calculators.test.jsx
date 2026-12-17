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

describe('Calculators component', () => {
  it('calculates BMI, calories, and daily steps on the frontend when inputs change', () => {
    renderCalculators();

    const heightInput = screen.getByLabelText(/height \(cm\)/i);
    const weightInput = screen.getByLabelText(/weight \(kg\)/i);

    fireEvent.change(heightInput, { target: { value: '180' } });
    fireEvent.change(weightInput, { target: { value: '81' } });

    expect(screen.getByTestId('bmi-value')).toHaveTextContent('25');
    expect(screen.getByTestId('bmi-status')).toHaveTextContent('Overweight');
    expect(screen.getByTestId('steps-value')).toHaveTextContent('10000 steps');

    fireEvent.click(screen.getByLabelText(/my focus is fat loss/i));
    expect(screen.getByTestId('steps-value')).toHaveTextContent('12000 steps');
  });
});
