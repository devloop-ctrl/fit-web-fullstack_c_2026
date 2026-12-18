import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { Formik, Form, Field, ErrorMessage } from 'formik';

import {
  updateProfile,
  verifyPassword,
  changePassword,
  resetStatus
} from '../features/UserSlice';

import { getBills } from '../features/StoreSlice';
import { getWorkouts } from '../features/FitnessSlice';

import { ProfileValidation } from '../validations/ProfileValidation';
import { ChangePasswordValidation } from '../validations/ChangePasswordValidation';

import Avatar from './Avatar';
import MapEmbed from './MapEmbed';

import {
  getCurrentLocation,
  detectCountry
} from '../utils/location';

const Profile = () => {
  // ==========================================
  // STATE & REDUX
  // ==========================================

  const dispatch = useDispatch();

  const { user, isSaving, isError, message } = useSelector(
    (state) => state.user
  );

  const { bills, isLoading: billsLoading } = useSelector(
    (state) => state.store
  );

  const { workouts } = useSelector(
    (state) => state.fitness
  );

  const isAdmin = user?.role?.toLowerCase() === 'admin';

  const selectedWorkouts = Array.isArray(user?.selectedWorkouts)
    ? user.selectedWorkouts
    : [];

  const [statusMessage, setStatusMessage] = useState('');
  const [noChangeMessage, setNoChangeMessage] = useState('');

  const [showLocation, setShowLocation] = useState(
    Boolean(user?.showLocation)
  );

  const [location, setLocation] = useState(user?.location || null);
  const [country, setCountry] = useState(user?.country || '');

  const [locationError, setLocationError] = useState('');
  const [locating, setLocating] = useState(false);

  const [passwordVerified, setPasswordVerified] = useState(false);
  const [checkingPassword, setCheckingPassword] = useState(false);

  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');

  const [replacingId, setReplacingId] = useState(null);
  const [replacementId, setReplacementId] = useState('');

  const [workoutStatus, setWorkoutStatus] = useState('');

  // ==========================================
  // EFFECTS
  // ==========================================

  useEffect(() => {
    dispatch(resetStatus());

    if (!isAdmin && user?._id) {
      dispatch(getBills(user._id));
      dispatch(getWorkouts());
    }
  }, [dispatch, isAdmin, user?._id]);

  // Keep local location settings synchronized with loaded user data.
  useEffect(() => {
    setShowLocation(Boolean(user?.showLocation));
    setLocation(user?.location || null);
    setCountry(user?.country || '');
  }, [user?.showLocation, user?.location, user?.country]);

  // ==========================================
  // LOCATION HANDLER
  // ==========================================

  const handleToggleLocation = async (checked) => {
    setShowLocation(checked);
    setLocationError('');
    setNoChangeMessage('');
    setStatusMessage('');

    if (!checked) {
      const result = await dispatch(
        updateProfile({
          _id: user._id,
          showLocation: false,
          country: '',
          location: null
        })
      );

      if (updateProfile.fulfilled.match(result)) {
        setLocation(null);
        setCountry('');
        setStatusMessage('Location sharing disabled.');
      } else {
        setShowLocation(true);
        setLocationError('Could not disable location sharing.');
      }

      return;
    }

    setLocating(true);

    try {
      const reading = await getCurrentLocation();

      const detected = await detectCountry(reading.location);

      const result = await dispatch(
        updateProfile({
          _id: user._id,
          showLocation: true,
          country: detected,
          location: reading.location
        })
      );

      if (updateProfile.fulfilled.match(result)) {
        setLocation(reading.location);
        setCountry(detected);

        setStatusMessage(
          detected
            ? `Location enabled (${detected}).`
            : 'Location enabled.'
        );
      } else {
        setShowLocation(false);
        setLocationError('Could not save your location.');
      }
    } catch (err) {
      setShowLocation(false);
      setLocationError(
        err.message || 'Unable to detect your location.'
      );
    } finally {
      setLocating(false);
    }
  };

  // ==========================================
  // PROFILE SAVE HANDLER
  // ==========================================

  const handleProfileSubmit = async (values) => {
    setStatusMessage('');
    setNoChangeMessage('');

    const nextUsername = values.username.trim();
    const nextName = values.name.trim();
    const nextPhone = values.phone.trim();

    const currentCountry = user.showLocation
      ? user.country || ''
      : '';

    const nextCountry = showLocation
      ? country.trim()
      : '';

    const hasChanges =
      nextUsername !== (user.username || '') ||
      nextName !== (user.name || '') ||
      nextPhone !== (user.phone || '') ||
      showLocation !== Boolean(user.showLocation) ||
      nextCountry !== currentCountry;

    if (!hasChanges) {
      setNoChangeMessage(
        'No changes detected — please make a change first.'
      );
      return;
    }

    const result = await dispatch(
      updateProfile({
        _id: user._id,
        username: nextUsername,
        name: nextName,
        phone: nextPhone,
        showLocation,
        country: nextCountry,
        location: showLocation ? location : null
      })
    );

    if (updateProfile.fulfilled.match(result)) {
      setStatusMessage('Profile updated successfully.');
    }
  };

  // ==========================================
  // PASSWORD HANDLERS
  // ==========================================

  const handleCheckOldPassword = async (oldPassword) => {
    setPasswordError('');
    setPasswordSuccess('');

    if (!oldPassword) {
      setPasswordError('Please enter your old password first.');
      setPasswordVerified(false);
      return;
    }

    setCheckingPassword(true);

    const result = await dispatch(
      verifyPassword({
        userId: user._id,
        oldPassword
      })
    );

    setCheckingPassword(false);

    if (
      verifyPassword.fulfilled.match(result) &&
      result.payload.valid
    ) {
      setPasswordVerified(true);

      setPasswordSuccess(
        'Old password verified. You can now set a new password.'
      );
    } else {
      setPasswordVerified(false);

      setPasswordError(
        result.payload?.message ||
        result.payload ||
        'Old password is incorrect.'
      );
    }
  };

  const handlePasswordSubmit = async (
    values,
    { resetForm }
  ) => {
    setPasswordError('');
    setPasswordSuccess('');

    if (!passwordVerified) {
      setPasswordError(
        'Please verify your old password first.'
      );
      return;
    }

    const result = await dispatch(
      changePassword({
        userId: user._id,
        currentPassword: values.currentPassword,
        newPassword: values.newPassword
      })
    );

    if (changePassword.fulfilled.match(result)) {
      resetForm();
      setPasswordVerified(false);

      setPasswordSuccess(
        'Password updated successfully.'
      );
    } else {
      setPasswordError(
        result.payload || 'Could not update password.'
      );
    }
  };

  // ==========================================
  // WORKOUT HANDLERS
  // ==========================================

  const handleDeleteWorkout = async (workoutId) => {
    setWorkoutStatus('');

    const nextWorkouts = selectedWorkouts.filter(
      (w) => w._id !== workoutId
    );

    const result = await dispatch(
      updateProfile({
        _id: user._id,
        selectedWorkouts: nextWorkouts
      })
    );

    if (updateProfile.fulfilled.match(result)) {
      setWorkoutStatus('Workout removed from your list.');
    }
  };

  const handleStartReplace = (workout) => {
    setWorkoutStatus('');
    setReplacingId(workout._id);
    setReplacementId(workout._id);
  };

  const handleConfirmReplace = async (oldId) => {
    const picked = workouts.find(
      (w) => w._id === replacementId
    );

    if (!picked) return;

    const nextWorkouts = selectedWorkouts.map((w) =>
      w._id === oldId
        ? {
            _id: picked._id,
            title: picked.title,
            category: picked.category,
            difficulty: picked.difficulty,
            durationMins: picked.durationMins,
            exercises: picked.exercises
          }
        : w
    );

    const result = await dispatch(
      updateProfile({
        _id: user._id,
        selectedWorkouts: nextWorkouts
      })
    );

    if (updateProfile.fulfilled.match(result)) {
      setReplacingId(null);

      setWorkoutStatus(
        `Workout replaced with ${picked.title}.`
      );
    }
  };

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <section className="space-y-6">

      {/* PAGE HEADER */}

      <div className="border-b border-slate-200 pb-3">
        <h2 className="text-xl font-bold text-slate-900">
          My Profile
        </h2>

        <p className="text-xs text-slate-500">
          Update your profile details, renew your password,
          or manage your optional location display.
        </p>
      </div>

      {/* ======================================
          TOP SECTION: MAP LEFT / ACCOUNT RIGHT
      ====================================== */}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">

        {/* ==================================
            LEFT COLUMN: LOCATION MAP
        ================================== */}

        <div className="flat-box overflow-hidden">

          <div className="p-3 border-b border-slate-200 bg-slate-50">
            <span className="font-bold text-xs text-slate-800">
              My Location Map
            </span>
          </div>

          <div className="p-4">

            {showLocation && (location || user?.location) ? (

              <MapEmbed
                location={location || user.location}
                height={350}
                title="My Location"
              />

            ) : (

              <div className="h-[350px] flex flex-col items-center justify-center bg-slate-50 rounded border border-slate-200 text-center p-4">

                <span className="text-4xl mb-3">
                  📍
                </span>

                <p className="text-sm font-semibold text-slate-700">
                  Location map is disabled
                </p>

                <p className="text-xs text-slate-500 mt-2">
                  Enable location sharing in Account Overview
                  to display your map.
                </p>

              </div>

            )}

            {locating && (
              <p className="text-xs text-blue-600 mt-3">
                Detecting your location...
              </p>
            )}

            {locationError && (
              <div className="mt-3 p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">
                {locationError}
              </div>
            )}

          </div>
        </div>

        {/* ==================================
            RIGHT COLUMN: ACCOUNT OVERVIEW
        ================================== */}

        <div className="flat-box overflow-hidden">

          <div className="p-3 border-b border-slate-200 bg-slate-50">
            <span className="font-bold text-xs text-slate-800">
              Account Overview
            </span>
          </div>

          <div className="p-4 text-xs space-y-3">

            {/* USER AVATAR */}

            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">

              <Avatar user={user} size={56} />

              <div>
                <p className="font-bold text-sm text-slate-900">

                  {user.username}

                  {user.showLocation && user.country && (
                    <span className="ml-2 px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[11px] font-medium">
                      {user.country}
                    </span>
                  )}

                </p>

                <p className="text-slate-500">
                  {user.role}
                </p>
              </div>

            </div>

            {/* ACCOUNT DETAILS */}

            <p className="flex justify-between gap-3">
              <span className="text-slate-500">User ID</span>
              <span className="font-semibold text-slate-900 break-all text-right">
                {user.userId || user._id}
              </span>
            </p>

            <p className="flex justify-between">
              <span className="text-slate-500">Username</span>
              <span className="font-semibold text-slate-900">
                {user.username}
              </span>
            </p>

            <p className="flex justify-between">
              <span className="text-slate-500">Full Name</span>
              <span className="font-semibold text-slate-900">
                {user.name || '-'}
              </span>
            </p>

            <p className="flex justify-between gap-3">
              <span className="text-slate-500">Email</span>
              <span className="font-semibold text-slate-900 text-right break-all">
                {user.email}
              </span>
            </p>

            <p className="flex justify-between">
              <span className="text-slate-500">Phone</span>
              <span className="font-semibold text-slate-900">
                {user.phone || '-'}
              </span>
            </p>

            <p className="flex justify-between">
              <span className="text-slate-500">Country</span>
              <span className="font-semibold text-slate-900">
                {user.showLocation && user.country
                  ? user.country
                  : 'Hidden'}
              </span>
            </p>

            {/* LOCATION SETTINGS */}

            <div className="pt-3 border-t border-slate-100 space-y-3">

              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">

                <input
                  type="checkbox"
                  checked={showLocation}
                  disabled={locating}
                  onChange={(e) =>
                    handleToggleLocation(e.target.checked)
                  }
                />

                Show my location map &amp; country next to my username

              </label>

              {locating && (
                <p className="text-slate-500">
                  Detecting your location...
                </p>
              )}

              {locationError && (
                <div className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">
                  {locationError}
                </div>
              )}

              {showLocation && (

                <div>

                  <label
                    htmlFor="country"
                    className="block text-xs text-slate-600 mb-1"
                  >
                    Country / Region
                  </label>

                  <input
                    id="country"
                    type="text"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="e.g. Oman"
                    className="w-full px-3 py-1.5 text-xs flat-input"
                  />

                </div>

              )}

            </div>

          </div>
        </div>

      </div>

      {/* ======================================
          EDIT PROFILE & RENEW PASSWORD
      ====================================== */}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">

        {/* EDIT PROFILE */}

        <div className="flat-box overflow-hidden">

          <div className="p-3 border-b border-slate-200 bg-slate-50">
            <span className="font-bold text-xs text-slate-800">
              Edit Profile
            </span>
          </div>

          <Formik
            enableReinitialize
            initialValues={{
              username: user.username || '',
              name: user.name || '',
              email: user.email || '',
              phone: user.phone || ''
            }}
            validationSchema={ProfileValidation}
            onSubmit={handleProfileSubmit}
          >

            <Form noValidate className="p-4 space-y-3">

              {isError && message && (
                <div className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">
                  {message}
                </div>
              )}

              {noChangeMessage && (
                <p className="p-2.5 bg-amber-50 border border-amber-200 rounded text-xs text-amber-800">
                  {noChangeMessage}
                </p>
              )}

              {statusMessage && (
                <p className="p-2.5 bg-emerald-50 border border-emerald-200 rounded text-xs text-emerald-800">
                  {statusMessage}
                </p>
              )}

              <div>
                <label htmlFor="profile-email" className="block text-xs font-medium text-slate-700 mb-1">
                  Email (read-only)
                </label>

                <Field
                  id="profile-email"
                  name="email"
                  type="email"
                  readOnly
                  disabled
                  className="w-full px-3 py-2 text-xs flat-input bg-slate-100 text-slate-500"
                />
              </div>

              <div>
                <label htmlFor="profile-username" className="block text-xs font-medium text-slate-700 mb-1">
                  Username
                </label>

                <Field
                  id="profile-username"
                  name="username"
                  type="text"
                  className="w-full px-3 py-2 text-xs flat-input"
                />

                <ErrorMessage
                  name="username"
                  component="p"
                  className="text-[11px] text-red-600 mt-1"
                />
              </div>

              <div>
                <label htmlFor="profile-name" className="block text-xs font-medium text-slate-700 mb-1">
                  Full Name
                </label>

                <Field
                  id="profile-name"
                  name="name"
                  type="text"
                  className="w-full px-3 py-2 text-xs flat-input"
                />

                <ErrorMessage
                  name="name"
                  component="p"
                  className="text-[11px] text-red-600 mt-1"
                />
              </div>

              <div>
                <label htmlFor="profile-phone" className="block text-xs font-medium text-slate-700 mb-1">
                  Phone
                </label>

                <Field
                  id="profile-phone"
                  name="phone"
                  type="tel"
                  className="w-full px-3 py-2 text-xs flat-input"
                />

                <ErrorMessage
                  name="phone"
                  component="p"
                  className="text-[11px] text-red-600 mt-1"
                />
              </div>

              <button
                id="save-profile"
                data-testid="save-profile"
                type="submit"
                disabled={isSaving}
                className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flat-btn cursor-pointer"
              >
                {isSaving ? 'Saving...' : 'Save Changes'}
              </button>

            </Form>

          </Formik>

        </div>

        {/* RENEW PASSWORD */}

        <div className="flat-box overflow-hidden">

          <div className="p-3 border-b border-slate-200 bg-slate-50">
            <span className="font-bold text-xs text-slate-800">
              Renew Password
            </span>
          </div>

          <Formik
            initialValues={{
              currentPassword: '',
              newPassword: '',
              confirmPassword: ''
            }}
            validationSchema={ChangePasswordValidation}
            onSubmit={handlePasswordSubmit}
          >

            {({ values, handleChange }) => (

              <Form noValidate className="p-4 space-y-3">

                {passwordError && (
                  <div className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">
                    {passwordError}
                  </div>
                )}

                {passwordSuccess && (
                  <p className="p-2.5 bg-emerald-50 border border-emerald-200 rounded text-xs text-emerald-800">
                    {passwordSuccess}
                  </p>
                )}

                <div>
                  <label htmlFor="currentPassword" className="block text-xs font-medium text-slate-700 mb-1">
                    Old Password
                  </label>

                  <div className="flex gap-2">

                    <input
                      id="currentPassword"
                      name="currentPassword"
                      type="password"
                      value={values.currentPassword}
                      onChange={(e) => {
                        handleChange(e);
                        setPasswordVerified(false);
                      }}
                      className="w-full px-3 py-2 text-xs flat-input"
                    />

                    <button
                      id="check-password-profile"
                      data-testid="check-password-profile"
                      type="button"
                      onClick={() =>
                        handleCheckOldPassword(values.currentPassword)
                      }
                      disabled={checkingPassword}
                      className="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flat-btn cursor-pointer shrink-0"
                    >
                      {checkingPassword ? 'Checking...' : 'Check'}
                    </button>

                  </div>

                  <ErrorMessage
                    name="currentPassword"
                    component="p"
                    className="text-[11px] text-red-600 mt-1"
                  />
                </div>

                <div>
                  <label htmlFor="newPassword" className="block text-xs font-medium text-slate-700 mb-1">
                    New Password
                  </label>

                  <Field
                    id="newPassword"
                    name="newPassword"
                    type="password"
                    disabled={!passwordVerified}
                    className="w-full px-3 py-2 text-xs flat-input disabled:bg-slate-100 disabled:text-slate-400"
                  />

                  <ErrorMessage
                    name="newPassword"
                    component="p"
                    className="text-[11px] text-red-600 mt-1"
                  />
                </div>

                <div>
                  <label htmlFor="confirmPassword" className="block text-xs font-medium text-slate-700 mb-1">
                    Confirm New Password
                  </label>

                  <Field
                    id="confirmPassword"
                    name="confirmPassword"
                    type="password"
                    disabled={!passwordVerified}
                    className="w-full px-3 py-2 text-xs flat-input disabled:bg-slate-100 disabled:text-slate-400"
                  />

                  <ErrorMessage
                    name="confirmPassword"
                    component="p"
                    className="text-[11px] text-red-600 mt-1"
                  />
                </div>

                <button
                  id="update-password-profile"
                  data-testid="update-password-profile"
                  type="submit"
                  disabled={!passwordVerified || isSaving}
                  className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flat-btn cursor-pointer disabled:bg-slate-400 disabled:cursor-not-allowed"
                >
                  {isSaving ? 'Updating...' : 'Update Password'}
                </button>

              </Form>

            )}

          </Formik>

        </div>

      </div>

      {/* ======================================
          MEMBER BILLS
      ====================================== */}

      {!isAdmin && (

        <div className="flat-box overflow-hidden">

          <div className="p-3 border-b border-slate-200 bg-slate-50">
            <span className="font-bold text-xs text-slate-800">
              My Bills ({bills.length})
            </span>
          </div>

          <div className="overflow-x-auto">

            <table className="w-full text-left text-xs">

              <thead className="bg-white border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="px-4 py-2">Invoice #</th>
                  <th className="px-4 py-2">Items</th>
                  <th className="px-4 py-2">Amount</th>
                  <th className="px-4 py-2">Date</th>
                  <th className="px-4 py-2">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">

                {billsLoading && bills.length === 0 && (
                  <tr>
                    <td colSpan="5" className="px-4 py-6 text-center text-slate-400">
                      Loading bills...
                    </td>
                  </tr>
                )}

                {!billsLoading && bills.length === 0 && (
                  <tr>
                    <td colSpan="5" className="px-4 py-6 text-center text-slate-400">
                      No bills found.
                    </td>
                  </tr>
                )}

                {bills.map((bill) => (

                  <tr key={bill._id} className="hover:bg-slate-50">

                    <td className="px-4 py-2 font-mono font-bold text-slate-900">
                      INV-{String(bill._id || '').slice(-6).toUpperCase()}
                    </td>

                    <td className="px-4 py-2 text-slate-600">
                      {(bill.items || [])
                        .map((item) => `${item.title} x${item.qty}`)
                        .join(', ')}
                    </td>

                    <td className="px-4 py-2 font-mono font-semibold">
                      ${Number(bill.total || 0).toFixed(2)}
                    </td>

                    <td className="px-4 py-2 text-slate-500">
                      {bill.date
                        ? new Date(bill.date).toLocaleDateString()
                        : '-'}
                    </td>

                    <td className="px-4 py-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                          bill.isPaid
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {bill.isPaid ? 'Paid' : 'Pending'}
                      </span>
                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

        </div>

      )}

      {/* ======================================
          MY WORKOUTS
      ====================================== */}

      {!isAdmin && (

        <div className="flat-box overflow-hidden">

          <div className="p-3 border-b border-slate-200 bg-slate-50 flex justify-between items-center">

            <span className="font-bold text-xs text-slate-800">
              My Workout ({selectedWorkouts.length})
            </span>

            <Link
              to="/workouts"
              className="text-xs text-slate-700 hover:text-slate-900 underline"
            >
              Browse Workouts
            </Link>

          </div>

          <div className="p-4 space-y-3 text-xs">

            {workoutStatus && (
              <p className="p-2.5 bg-emerald-50 border border-emerald-200 rounded text-emerald-800">
                {workoutStatus}
              </p>
            )}

            {selectedWorkouts.length === 0 && (
              <p className="text-center text-slate-400 py-4">
                No workout selected yet. Visit the Workouts page to select a routine.
              </p>
            )}

            {selectedWorkouts.map((workout) => (

              <div
                key={workout._id}
                className="p-3 border border-slate-200 rounded space-y-2"
              >

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">

                  <div>

                    <p className="font-bold text-slate-900">
                      {workout.title}
                    </p>

                    <p className="text-[11px] text-slate-500">
                      {workout.category} · {workout.difficulty} · {workout.durationMins} mins
                    </p>

                    {workout.exercises && (
                      <p className="text-[11px] text-slate-600 mt-1 font-mono">
                        {workout.exercises}
                      </p>
                    )}

                  </div>

                  <div className="flex items-center gap-2 shrink-0">

                    <button
                      id={`replace-workout-profile-${workout._id}`}
                      data-testid="replace-workout-profile"
                      type="button"
                      onClick={() => handleStartReplace(workout)}
                      className="px-2.5 py-1 border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs flat-btn cursor-pointer"
                    >
                      Replace
                    </button>

                    <button
                      id={`delete-workout-profile-${workout._id}`}
                      data-testid="delete-workout-profile"
                      type="button"
                      onClick={() => handleDeleteWorkout(workout._id)}
                      className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white text-xs flat-btn cursor-pointer"
                    >
                      Delete
                    </button>

                  </div>

                </div>

                {/* REPLACE WORKOUT DROPDOWN */}

                {replacingId === workout._id && (

                  <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">

                    <select
                      value={replacementId}
                      onChange={(e) => setReplacementId(e.target.value)}
                      className="px-2.5 py-1.5 text-xs flat-input flex-1 min-w-[180px]"
                    >

                      {workouts.map((w) => (
                        <option key={w._id} value={w._id}>
                          {w.title} ({w.category} - {w.difficulty})
                        </option>
                      ))}

                    </select>

                    <button
                      id="confirm-replace-profile"
                      type="button"
                      onClick={() => handleConfirmReplace(workout._id)}
                      className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs flat-btn cursor-pointer"
                    >
                      Confirm Replace
                    </button>

                    <button
                      id="cancel-profile"
                      type="button"
                      onClick={() => setReplacingId(null)}
                      className="px-3 py-1.5 border border-slate-200 text-xs flat-btn cursor-pointer"
                    >
                      Cancel
                    </button>

                  </div>

                )}

              </div>

            ))}

          </div>

        </div>

      )}

    </section>
  );
};

export default Profile;
