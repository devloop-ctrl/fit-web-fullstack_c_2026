import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import { verifyPassword, changePassword, resetStatus } from '../features/UserSlice';
import { ChangePasswordValidation } from '../validations/ChangePasswordValidation';

// Logged-in page for verifying old password and updating to a new password
const Resetpassword = () => {
  const dispatch = useDispatch();
  const { user, isSaving } = useSelector((state) => state.user);

  const [passwordVerified, setPasswordVerified] = useState(false);
  const [checkingPassword, setCheckingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');

  // Clear old status messages on mount
  useEffect(() => {
    dispatch(resetStatus());
  }, [dispatch]);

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
    <section className="max-w-md mx-auto space-y-6">
      <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Reset Password</h2>
          <p className="text-xs text-slate-500">Verify your old password to set a new password.</p>
        </div>
        <Link to="/profile" className="px-3 py-1.5 border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-medium flat-btn">
          Back to Profile
        </Link>
      </div>

      <div className="flat-box overflow-hidden">
        <div className="p-3 border-b border-slate-200 bg-slate-50">
          <span className="font-bold text-xs text-slate-800">Renew Password ({user?.email})</span>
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
    </section>
  );
};

export default Resetpassword;
