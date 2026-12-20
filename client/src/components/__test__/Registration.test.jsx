import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import userReducer from '../../features/UserSlice';
import fitnessReducer from '../../features/FitnessSlice';
import storeReducer from '../../features/StoreSlice';
import workoutReducer from '../../features/WorkoutSlice';
import Registration from '../Registration';

const renderRegistration = () => {
  const testStore = configureStore({
    reducer: {
      user: userReducer,
      fitness: fitnessReducer,
      store: storeReducer,
      workout: workoutReducer
    }
  });
  return render(
    <Provider store={testStore}>
      <MemoryRouter>
        <Registration />
      </MemoryRouter>
    </Provider>
  );
};

describe('Registration', () => {
  // Test 1: Checks that submitting an empty registration form shows required errors; fails if required rules are removed
  it('shows required errors when registration fields are empty', async () => {
    renderRegistration();
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(screen.getByText(/username is required/i)).toBeInTheDocument();
      expect(screen.getByText(/email is required/i)).toBeInTheDocument();
      expect(screen.getByText(/phone number is required/i)).toBeInTheDocument();
      expect(screen.getByText(/password is required/i)).toBeInTheDocument();
    });
  });

  // Test 2: Checks that typing a phone number in the email field and mismatched passwords shows validation errors; fails if email/match rules are missing
  it('shows validation errors when a phone number is typed in email and passwords do not match', async () => {
    renderRegistration();
    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: '91234567' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'secret123' } });
    fireEvent.change(screen.getByLabelText(/repeat password/i), { target: { value: 'different' } });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(screen.getByText(/enter a valid email/i)).toBeInTheDocument();
      expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
    });
  });
});
