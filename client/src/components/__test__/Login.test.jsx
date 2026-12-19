import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import userReducer from '../../features/UserSlice';
import fitnessReducer from '../../features/FitnessSlice';
import storeReducer from '../../features/StoreSlice';
import Login from '../Login';

const renderLogin = () => {
  const testStore = configureStore({
    reducer: { user: userReducer, fitness: fitnessReducer, store: storeReducer }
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
  // Checks that an empty login form shows required errors; it fails if the Yup required rules are removed
  it('shows required errors when email and password are empty', async () => {
    renderLogin();
    fireEvent.click(screen.getByRole('button', { name: /log in/i }));

    await waitFor(() => {
      expect(screen.getByText(/email is required/i)).toBeInTheDocument();
      expect(screen.getByText(/password is required/i)).toBeInTheDocument();
    });
  });

  // Checks that an invalid email and a password shorter than 6 characters are rejected; it fails if email or min-length rules are missing
  it('shows validation errors for an invalid email and short password', async () => {
    renderLogin();
    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'not-an-email' } });
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: '123' } });
    fireEvent.click(screen.getByRole('button', { name: /log in/i }));

    await waitFor(() => {
      expect(screen.getByText(/enter a valid email/i)).toBeInTheDocument();
      expect(screen.getByText(/at least 6 characters/i)).toBeInTheDocument();
    });
  });
});
