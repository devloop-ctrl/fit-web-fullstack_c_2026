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

  // TEST 1 (PASS): Submit empty fields and verify all required errors appear
  it('shows required errors when all fields are empty', async () => {
    renderRegistration();

    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(screen.getByText(/username is required/i)).toBeInTheDocument();
      expect(screen.getByText(/email is required/i)).toBeInTheDocument();
      expect(screen.getByText(/phone number is required/i)).toBeInTheDocument();
      expect(screen.getByText(/password is required/i)).toBeInTheDocument();
      expect(screen.getByText(/please repeat the password/i)).toBeInTheDocument();
    });
  });

  // TEST 2 (PASS): Enter invalid values and verify validation errors appear
  it('shows validation errors when fields have invalid values', async () => {
    renderRegistration();

    fireEvent.change(screen.getByLabelText(/username/i), {
      target: { value: '123456' }
    });

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: '123456' }
    });

    fireEvent.change(screen.getByLabelText(/phone number/i), {
      target: { value: '22222222' }
    });

    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: '123456' }
    });

    fireEvent.change(screen.getByLabelText(/repeat password/i), {
      target: { value: '654321' }
    });

    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(screen.getByText(/username must contain letters only/i)).toBeInTheDocument();
      expect(screen.getByText(/enter a valid email/i)).toBeInTheDocument();
      expect(screen.getByText(/phone must be an 8-digit omani number starting with 7 or 9/i)).toBeInTheDocument();
      expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
    });
  });

  // TEST 3 (FAIL): Fails in terminal because it expects the wrong error message
  /*
  it('fails because it expects the wrong phone error message', async () => {
    renderRegistration();

    fireEvent.change(screen.getByLabelText(/phone number/i), {
      target: { value: '22222222' }
    });

    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      // Actual message: "Phone must be an 8-digit Omani number starting with 7 or 9"
      // Expected here: a wrong message intentionally so the test fails
      expect(screen.getByText(/invalid phone number format/i)).toBeInTheDocument();
    });
  });
*/
});