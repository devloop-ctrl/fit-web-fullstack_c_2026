import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import userReducer from '../../features/UserSlice';
import fitnessReducer from '../../features/FitnessSlice';
import storeReducer from '../../features/StoreSlice';
import Registration from '../Registration';

// Helper to render Registration wrapped in Redux Provider and MemoryRouter
const renderRegistration = () => {
  const testStore = configureStore({
    reducer: { user: userReducer, fitness: fitnessReducer, store: storeReducer }
  });
  return render(
    <Provider store={testStore}>
      <MemoryRouter>
        <Registration />
      </MemoryRouter>
    </Provider>
  );
};

describe('Registration component', () => {
  // Test 1: Verifies that all 5 registration inputs and the Create Account button are rendered
  it('renders all registration inputs and submit button', () => {
    renderRegistration();
    expect(screen.getByLabelText(/username/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/phone number/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/repeat password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /create account/i })).toBeInTheDocument();
  });

  // Test 2: Submits an empty form and expects Yup required error messages for all mandatory fields
  it('shows required validation errors when submitting empty form', async () => {
    renderRegistration();
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(screen.getByText(/username is required/i)).toBeInTheDocument();
      expect(screen.getByText(/email is required/i)).toBeInTheDocument();
      expect(screen.getByText(/phone number is required/i)).toBeInTheDocument();
      expect(screen.getByText(/password is required/i)).toBeInTheDocument();
    });
  });

  // Test 3: Enters an invalid email string and expects the Yup email format error message
  it('shows email validation error for an invalid email address', async () => {
    renderRegistration();
    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'not-an-email' } });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(screen.getByText(/enter a valid email/i)).toBeInTheDocument();
    });
  });

  // Test 4: Enters different password and repeat password values and expects a mismatch error
  it('shows mismatch error when passwords do not match', async () => {
    renderRegistration();
    fireEvent.change(screen.getByLabelText(/username/i), { target: { value: 'alwarith' } });
    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'test@example.com' } });
    fireEvent.change(screen.getByLabelText(/phone number/i), { target: { value: '99999999' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'secret123' } });
    fireEvent.change(screen.getByLabelText(/repeat password/i), { target: { value: 'different' } });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
    });
  });
});
