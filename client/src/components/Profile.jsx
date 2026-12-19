import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import { updateProfile, verifyPassword, changePassword, resetStatus } from '../features/UserSlice';
import { ProfileValidation } from '../validations/ProfileValidation';
import { ChangePasswordValidation } from '../validations/ChangePasswordValidation';
import Avatar from './Avatar';

// Renders the user's profile (read-only until Edit Profile is clicked) and password renewal
const Profile = () => {
  const dispatch = useDispatch();
  const { user, isSaving, isError, message } = useSelector((state) => state.user);

  const [isEditing, setIsEditing] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [noChangeMessage, setNoChangeMessage] = useState('');

  const [passwordVerified, setPasswordVerified] = useState(false);
  const [checkingPassword, setCheckingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');

  // Clear old status messages on mount
  useEffect(() => {
    dispatch(resetStatus());
  }, [dispatch]);

  // Save updated username, full name, and phone (email stays read-only)
  const handleProfileSubmit = async (values) => {
    setStatusMessage('');
    setNoChangeMessage('');

    const nextUsername = values.username.trim();
    const nextName = values.name.trim();
    const nextPhone = values.phone.trim();

    const hasChanges =
      nextUsername !== (user.username || '') ||
      nextName !== (user.name || '') ||
      nextPhone !== (user.phone || '');

    if (!hasChanges) {
      setNoChangeMessage('No changes detected — please make a change first.');
      return;
    }

    const result = await dispatch(
      updateProfile({
        _id: user._id,
        username: nextUsername,
        name: nextName,
        phone: nextPhone
      })
    );
    if (updateProfile.fulfilled.match(result)) {
      setIsEditing(false);
      setStatusMessage('Profile updated successfully.');
    }
  };

  // Verify old password using bcrypt on the server
  const handleCheckOldPassword = async (oldPassword) => {
    setPasswordError('');
    setPasswordSuccess('');
    if (!oldPassword) {
      setPasswordError('Please enter your old password first.');
      setPasswordVerified(false);
      return;
    }

    setCheckingPassword(true);
    const result = await dispatch(verifyPassword({ email: user.email, userId: user._id, oldPassword }));
    setCheckingPassword(false);

    if (verifyPassword.fulfilled.match(result) && result.payload.valid) {
      setPasswordVerified(true);
      setPasswordSuccess('Old password verified. You can now set a new password.');
    } else {
      setPasswordVerified(false);
      setPasswordError(result.payload?.message || result.payload || 'Old password is incorrect.');
    }
  };

  // Update password with bcrypt hashing on the server
  const handlePasswordSubmit = async (values, { resetForm }) => {
    setPasswordError('');
    setPasswordSuccess('');
    if (!passwordVerified) {
      setPasswordError('Please verify your old password first.');
      return;
    }

    const result = await dispatch(
      changePassword({
        email: user.email,
        userId: user._id,
        currentPassword: values.currentPassword,
        newPassword: values.newPassword
      })
    );
    if (changePassword.fulfilled.match(result)) {
      resetForm();
      setPasswordVerified(false);
      setPasswordSuccess('Password updated successfully.');
    } else {
      setPasswordError(result.payload || 'Could not update password.');
    }
  };

  return (
    <section className="space-y-6">
      <div className="border-b border-slate-200 pb-3">
        <h2 className="text-xl font-bold text-slate-900">My Profile</h2>
        <p className="text-xs text-slate-500">
          View or update your personal details and renew your password.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Account Overview */}
        <div className="flat-box overflow-hidden">
          <div className="p-3 border-b border-slate-200 bg-slate-50">
            <span className="font-bold text-xs text-slate-800">Account Overview</span>
          </div>

          <div className="p-4 text-xs space-y-3">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
              <Avatar user={user} size={56} />
              <div>
                <p className="font-bold text-sm text-slate-900">{user.username}</p>
                <p className="text-slate-500">{user.role}</p>
              </div>
            </div>

            <p className="flex justify-between">
              <span className="text-slate-500">Email</span>
              <span className="font-semibold text-slate-900">{user.email}</span>
            </p>
            <p className="flex justify-between">
              <span className="text-slate-500">Username</span>
              <span className="font-semibold text-slate-900">{user.username}</span>
            </p>
            <p className="flex justify-between">
              <span className="text-slate-500">Full Name</span>
              <span className="font-semibold text-slate-900">{user.name || '-'}</span>
            </p>
            <p className="flex justify-between">
              <span className="text-slate-500">Phone</span>
              <span className="font-semibold text-slate-900">{user.phone || '-'}</span>
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {/* Edit Profile: Read-only until Edit Profile is clicked */}
          <div className="flat-box overflow-hidden">
            <div className="p-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <span className="font-bold text-xs text-slate-800">Edit Profile</span>
              {!isEditing && (
                <button
                  id="edit-profile-btn"
                  type="button"
                  onClick={() => {
                    setStatusMessage('');
                    setNoChangeMessage('');
                    setIsEditing(true);
                  }}
                  className="px-3 py-1 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flat-btn cursor-pointer"
                >
                  Edit Profile
                </button>
              )}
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
              {({ resetForm }) => (
                <Form noValidate className="p-4 space-y-3">
                  {isError && message && (
                    <div className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">{message}</div>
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
                      Email (Read-only)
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
                      readOnly={!isEditing}
                      disabled={!isEditing}
                      className="w-full px-3 py-2 text-xs flat-input disabled:bg-slate-100 disabled:text-slate-600"
                    />
                    <ErrorMessage name="username" component="p" className="text-[11px] text-red-600 mt-1" />
                  </div>

                  <div>
                    <label htmlFor="profile-name" className="block text-xs font-medium text-slate-700 mb-1">
                      Full Name
                    </label>
                    <Field
                      id="profile-name"
                      name="name"
                      type="text"
                      readOnly={!isEditing}
                      disabled={!isEditing}
                      className="w-full px-3 py-2 text-xs flat-input disabled:bg-slate-100 disabled:text-slate-600"
                    />
                    <ErrorMessage name="name" component="p" className="text-[11px] text-red-600 mt-1" />
                  </div>

                  <div>
                    <label htmlFor="profile-phone" className="block text-xs font-medium text-slate-700 mb-1">
                      Phone
                    </label>
                    <Field
                      id="profile-phone"
                      name="phone"
                      type="tel"
                      readOnly={!isEditing}
                      disabled={!isEditing}
                      className="w-full px-3 py-2 text-xs flat-input disabled:bg-slate-100 disabled:text-slate-600"
                    />
                    <ErrorMessage name="phone" component="p" className="text-[11px] text-red-600 mt-1" />
                  </div>

                  {isEditing && (
                    <div className="flex gap-2">
                      <button
                        id="save-profile"
                        data-testid="save-profile"
                        type="submit"
                        disabled={isSaving}
                        className="flex-1 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flat-btn cursor-pointer"
                      >
                        {isSaving ? 'Saving...' : 'Save Changes'}
                      </button>
                      <button
                        id="cancel-profile-edit"
                        type="button"
                        onClick={() => {
                          resetForm();
                          setNoChangeMessage('');
                          setIsEditing(false);
                        }}
                        className="px-4 py-2 border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold flat-btn cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </Form>
              )}
            </Formik>
          </div>

          {/* Renew Password */}
          <div className="flat-box overflow-hidden">
            <div className="p-3 border-b border-slate-200 bg-slate-50">
              <span className="font-bold text-xs text-slate-800">Renew Password</span>
            </div>

            <Formik
              initialValues={{ currentPassword: '', newPassword: '', confirmPassword: '' }}
              validationSchema={ChangePasswordValidation}
              onSubmit={handlePasswordSubmit}
            >
              {({ values, handleChange }) => (
                <Form noValidate className="p-4 space-y-3">
                  {passwordError && (
                    <div className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">{passwordError}</div>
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
                        onClick={() => handleCheckOldPassword(values.currentPassword)}
                        disabled={checkingPassword}
                        className="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flat-btn cursor-pointer shrink-0"
                      >
                        {checkingPassword ? 'Checking...' : 'Check'}
                      </button>
                    </div>
                    <ErrorMessage name="currentPassword" component="p" className="text-[11px] text-red-600 mt-1" />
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
                    <ErrorMessage name="newPassword" component="p" className="text-[11px] text-red-600 mt-1" />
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
                    <ErrorMessage name="confirmPassword" component="p" className="text-[11px] text-red-600 mt-1" />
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
      </div>
    </section>
  );
};

export default Profile;
