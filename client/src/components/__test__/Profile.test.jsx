import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import userReducer from '../../features/UserSlice';
import fitnessReducer from '../../features/FitnessSlice';
import storeReducer from '../../features/StoreSlice';
import Profile from '../Profile';

const mockUser = {
  _id: '65f000000000000000000001',
  userId: 'U-101',
  username: 'alwarith',
  name: 'Alwarith',
  email: 'alwarith@example.com',
  phone: '99001122',
  role: 'Admin',
  country: 'Oman',
  showLocation: false
};

const renderProfile = (userOverrides = {}) => {
  const testStore = configureStore({
    reducer: { user: userReducer, fitness: fitnessReducer, store: storeReducer },
    preloadedState: {
      user: {
        user: { ...mockUser, ...userOverrides },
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
        <Profile />
      </MemoryRouter>
    </Provider>
  );
};

describe('Profile component', () => {
  it('displays read-only email and editable username', () => {
    renderProfile();
    const emailInput = screen.getByLabelText(/email/i);
    expect(emailInput).toBeDisabled();
    expect(emailInput).toHaveValue('alwarith@example.com');

    const usernameInput = screen.getByLabelText(/^username$/i);
    fireEvent.change(usernameInput, { target: { value: 'alwarith_new' } });
    expect(usernameInput).toHaveValue('alwarith_new');
  });

  it('validates matching password confirmation when changing password', async () => {
    renderProfile();
    fireEvent.change(screen.getByLabelText(/^new password$/i), { target: { value: 'newpass123' } });
    fireEvent.change(screen.getByLabelText(/confirm new password/i), { target: { value: 'wrongpass' } });
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
    });
  });

  it('displays country badge when optional location is enabled', () => {
    renderProfile({ showLocation: true, country: 'Oman' });
    expect(screen.getAllByText('Oman').length).toBeGreaterThan(0);
    expect(screen.getByRole('checkbox')).toBeChecked();
  });
});
