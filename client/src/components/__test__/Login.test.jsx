import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import userReducer from '../../features/UserSlice';
import fitnessReducer from '../../features/FitnessSlice';
import storeReducer from '../../features/StoreSlice';
import workoutReducer from '../../features/WorkoutSlice';
import Login from '../Login';

const renderLogin = () => {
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
        <Login />
      </MemoryRouter>
    </Provider>
  );
};

describe('Login', () => {
  // Test 1: Checks that submitting an empty login form shows required errors; fails if required rules are removed
  it('shows required errors when login fields are empty', async () => {
    renderLogin();
    fireEvent.click(screen.getByRole('button', { name: /log in/i }));

    await waitFor(() => {
      expect(screen.getByText(/email is required/i)).toBeInTheDocument();
      expect(screen.getByText(/password is required/i)).toBeInTheDocument();
    });
  });

  // Test 2: Checks that typing a phone number in the email field and a short password shows validation errors; fails if email/min rules are missing
  it('shows validation errors when a phone number is typed in email and password is too short', async () => {
    renderLogin();
    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: '91234567' } });
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: '123' } });
    fireEvent.click(screen.getByRole('button', { name: /log in/i }));

    await waitFor(() => {
      expect(screen.getByText(/enter a valid email/i)).toBeInTheDocument();
      expect(screen.getByText(/at least 6 characters/i)).toBeInTheDocument();
    });
  });
});
