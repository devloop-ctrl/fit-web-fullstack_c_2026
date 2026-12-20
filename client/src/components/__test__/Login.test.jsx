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
  // TEST 1 (PASS): Submit empty login fields and verify required errors appear
  it('shows required errors when login fields are empty', async () => {
    renderLogin();
    fireEvent.click(screen.getByRole('button', { name: /log in/i }));

    await waitFor(() => {
      expect(screen.getByText(/email is required/i)).toBeInTheDocument();
      expect(screen.getByText(/password is required/i)).toBeInTheDocument();
    });
  });

  // TEST 2 (PASS): Enter invalid email and short password and verify validation errors appear
  it('shows validation errors when email is invalid and password is too short', async () => {
    renderLogin();
    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: '123456' } });
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: /log in/i }));

    await waitFor(() => {
      expect(screen.getByText(/enter a valid email/i)).toBeInTheDocument();
      expect(screen.getByText(/password must be at least 6 characters/i)).toBeInTheDocument();
    });
  });

  // TEST 3 (FAIL): Fails in terminal because it expects the wrong password error message
  /*
  it('fails because it expects the wrong password error message', async () => {
    renderLogin();
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: /log in/i }));

    await waitFor(() => {
      // Actual message: "Password must be at least 6 characters"
      // Expected here: a wrong message intentionally so the test fails
      expect(screen.getByText(/password is too weak/i)).toBeInTheDocument();
    });
  });
  */
});