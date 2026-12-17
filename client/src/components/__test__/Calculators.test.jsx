import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import userReducer from '../../features/UserSlice';
import fitnessReducer from '../../features/FitnessSlice';
import storeReducer from '../../features/StoreSlice';
import Calculators from '../Calculators';

// Helper to render Calculators with a preloaded logged-in member
const renderCalculators = () => {
  const testStore = configureStore({
    reducer: { user: userReducer, fitness: fitnessReducer, store: storeReducer },
    preloadedState: {
      user: {
        user: { _id: '65f000000000000000000002', username: 'member1', email: 'member@example.com', role: 'Member' },
        users: [],
        insights: [],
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
  // Test 1: Enters 180 cm and 81 kg and expects BMI score 25 with status Overweight
  it('calculates Overweight BMI when height is 180 and weight is 81', () => {
    renderCalculators();
    fireEvent.change(screen.getByLabelText(/height \(cm\)/i), { target: { value: '180' } });
    fireEvent.change(screen.getByLabelText(/weight \(kg\)/i), { target: { value: '81' } });

    expect(screen.getByTestId('bmi-value')).toHaveTextContent('25');
    expect(screen.getByTestId('bmi-status')).toHaveTextContent('Overweight');
  });

  // Test 2: Enters 175 cm and 68 kg and expects Normal BMI status (22.2)
  it('calculates Normal BMI when height is 175 and weight is 68', () => {
    renderCalculators();
    fireEvent.change(screen.getByLabelText(/height \(cm\)/i), { target: { value: '175' } });
    fireEvent.change(screen.getByLabelText(/weight \(kg\)/i), { target: { value: '68' } });

    expect(screen.getByTestId('bmi-value')).toHaveTextContent('22.2');
    expect(screen.getByTestId('bmi-status')).toHaveTextContent('Normal');
  });

  // Test 3: Changes goal from lose (-400 kcal) to gain (+350 kcal) and expects calorie target to increase by 750 kcal
  it('updates daily calorie target when switching goal between lose and gain', () => {
    renderCalculators();
    const goalSelect = screen.getByLabelText(/goal/i);

    fireEvent.change(goalSelect, { target: { value: 'lose' } });
    const loseCalories = Number(screen.getByTestId('calories-value').textContent.replace(/\D/g, ''));

    fireEvent.change(goalSelect, { target: { value: 'gain' } });
    const gainCalories = Number(screen.getByTestId('calories-value').textContent.replace(/\D/g, ''));

    expect(gainCalories - loseCalories).toBe(750);
  });

  // Test 4: Sets activity to High (13000) and checks Fat Loss Focus (+2000), expecting 15000 steps
  it('updates daily step target for high activity and fat loss focus', () => {
    renderCalculators();
    fireEvent.change(screen.getByLabelText(/activity level/i), { target: { value: 'high' } });
    expect(screen.getByTestId('steps-value')).toHaveTextContent('13000 steps');

    fireEvent.click(screen.getByLabelText(/my focus is fat loss/i));
    expect(screen.getByTestId('steps-value')).toHaveTextContent('15000 steps');
  });
});
