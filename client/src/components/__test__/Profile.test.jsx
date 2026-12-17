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
  showLocation: false,
  location: { lat: 23.588, lng: 58.3829 }
};

// Helper to render Profile with a preloaded Redux user
const renderProfile = (userOverrides = {}) => {
  const testStore = configureStore({
    reducer: { user: userReducer, fitness: fitnessReducer, store: storeReducer },
    preloadedState: {
      user: {
        user: { ...mockUser, ...userOverrides },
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
        <Profile />
      </MemoryRouter>
    </Provider>
  );
};

describe('Profile component', () => {
  // Test 1: Verifies email is disabled and clicking Save Changes with no edits shows the no-change message
  it('displays read-only email and shows no-change message when nothing was modified', async () => {
    renderProfile();
    const emailInput = screen.getByLabelText(/email/i);
    expect(emailInput).toBeDisabled();
    expect(emailInput).toHaveValue('alwarith@example.com');

    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
    await waitFor(() => {
      expect(screen.getByText(/no changes detected/i)).toBeInTheDocument();
    });
  });

  // Test 2: Verifies New Password, Confirm New Password, and Update Password remain disabled before Check succeeds
  it('keeps new password fields locked until old password is checked', () => {
    renderProfile();
    expect(screen.getByLabelText(/old password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /check/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/^new password$/i)).toBeDisabled();
    expect(screen.getByLabelText(/confirm new password/i)).toBeDisabled();
    expect(screen.getByRole('button', { name: /update password/i })).toBeDisabled();
  });

  // Test 3: Clicks Check with an empty Old Password input and expects an inline error while fields stay locked
  it('shows inline error when clicking Check with empty old password', () => {
    renderProfile();
    fireEvent.click(screen.getByRole('button', { name: /check/i }));
    expect(screen.getByText(/please enter your old password first/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^new password$/i)).toBeDisabled();
  });

  // Test 4: Enables showLocation and expects the country badge and embedded MapEmbed iframe in Account Overview
  it('displays country badge and embedded map in Account Overview when location is enabled', () => {
    renderProfile({ showLocation: true, country: 'Oman' });
    expect(screen.getAllByText('Oman').length).toBeGreaterThan(0);
    expect(screen.getByRole('checkbox')).toBeChecked();
    expect(screen.getByTitle('My location')).toBeInTheDocument();
  });
});
