import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import userReducer from '../../features/UserSlice';
import fitnessReducer from '../../features/FitnessSlice';
import storeReducer from '../../features/StoreSlice';
import Login from '../Login';

// Helper to render Login wrapped in Redux Provider and MemoryRouter
const renderLogin = (initialEntries = ['/login']) => {
  const testStore = configureStore({
    reducer: { user: userReducer, fitness: fitnessReducer, store: storeReducer }
  });
  return render(
    <Provider store={testStore}>
      <MemoryRouter initialEntries={initialEntries}>
        <Login />
      </MemoryRouter>
    </Provider>
  );
};

describe('Login component', () => {
  // Test 1: Checks that Email Address and Password inputs and Log In button render, and no OTP/forgot-password link exists
  it('renders email-only login fields and button without OTP link', () => {
    renderLogin();
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /log in/i })).toBeInTheDocument();
    expect(screen.queryByText(/forgot password/i)).not.toBeInTheDocument();
  });

  // Test 2: Submits empty inputs and expects Yup required error messages for email and password
  it('shows validation errors when submitting empty fields', async () => {
    renderLogin();
    fireEvent.click(screen.getByRole('button', { name: /log in/i }));

    await waitFor(() => {
      expect(screen.getByText(/email is required/i)).toBeInTheDocument();
      expect(screen.getByText(/password is required/i)).toBeInTheDocument();
    });
  });

  // Test 3: Enters an invalid email and a 3-character password, expecting email format and min-length errors
  it('shows validation errors for invalid email and short password', async () => {
    renderLogin();
    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'not-an-email' } });
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: '123' } });
    fireEvent.click(screen.getByRole('button', { name: /log in/i }));

    await waitFor(() => {
      expect(screen.getByText(/enter a valid email/i)).toBeInTheDocument();
      expect(screen.getByText(/at least 6 characters/i)).toBeInTheDocument();
    });
  });

  // Test 4: Passes a success message via router state (from Registration) and expects it to display inline
  it('displays registration success message passed via router state', () => {
    renderLogin([{ pathname: '/login', state: { successMessage: 'Registration successful. Please log in.' } }]);
    expect(screen.getByText(/registration successful\. please log in\./i)).toBeInTheDocument();
  });
});
