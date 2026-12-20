import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import { updateProfile, resetStatus } from '../features/UserSlice';
import { ProfileValidation } from '../validations/ProfileValidation';

// Renders the user's profile (read-only until Edit Profile is clicked)
const Profile = () => {
  const dispatch = useDispatch();
  const { user, isSaving, isError, message } = useSelector((state) => state.user);

  const [isEditing, setIsEditing] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [noChangeMessage, setNoChangeMessage] = useState('');

  // Clear old status messages on mount
  useEffect(() => {
    dispatch(resetStatus());
  }, [dispatch]);

  // Save updated username and phone (email stays read-only)
  const handleProfileSubmit = async (values) => {
    setStatusMessage('');
    setNoChangeMessage('');

    const nextUsername = values.username.trim();
    const nextPhone = values.phone.trim();

    const hasChanges =
      nextUsername !== (user.username || '') ||
      nextPhone !== (user.phone || '');

    if (!hasChanges) {
      setNoChangeMessage('No changes detected — please make a change first.');
      return;
    }

    const result = await dispatch(
      updateProfile({
        _id: user._id,
        username: nextUsername,
        phone: nextPhone
      })
    );
    if (updateProfile.fulfilled.match(result)) {
      setIsEditing(false);
      setStatusMessage('Profile updated successfully.');
    }
  };

  return (
    <section className="max-w-md mx-auto space-y-6">
      <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">My Profile</h2>
          <p className="text-xs text-slate-500">View or update your personal details.</p>
        </div>
        <Link
          to="/reset-password"
          className="px-3 py-1.5 border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold flat-btn"
        >
          Reset Password
        </Link>
      </div>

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
            email: user.email || '',
            phone: user.phone || ''
          }}
          validationSchema={ProfileValidation}
          onSubmit={handleProfileSubmit}
        >
          {({ values, setFieldValue, resetForm }) => (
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
                <label htmlFor="profile-phone" className="block text-xs font-medium text-slate-700 mb-1">
                  Phone
                </label>
                <input
                  id="profile-phone"
                  name="phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={8}
                  value={values.phone}
                  onChange={(e) => setFieldValue('phone', e.target.value.replace(/\D/g, ''))}
                  readOnly={!isEditing}
                  disabled={!isEditing}
                  placeholder="e.g. 91234567"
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
    </section>
  );
};

export default Profile;
