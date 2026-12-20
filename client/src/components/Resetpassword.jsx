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

  useEffect(() => {
    dispatch(resetStatus());
  }, [dispatch]);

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
    <section className="page-narrow">
      <div className="section">
        <div className="row-between mb-md">
          <h2 className="page-title">Reset Password</h2>
          <Link to="/profile" className="btn btn-sm">Back to Profile</Link>
        </div>

        <Formik
          initialValues={{ currentPassword: '', newPassword: '', confirmPassword: '' }}
          validationSchema={ChangePasswordValidation}
          onSubmit={handlePasswordSubmit}
        >
          {({ values, handleChange }) => (
            <Form noValidate>
              {passwordError && <p className="error-msg">{passwordError}</p>}
              {passwordSuccess && <p className="success-msg">{passwordSuccess}</p>}

              <div className="form-group">
                <label htmlFor="currentPassword" className="label">Old Password</label>
                <div className="row">
                  <input
                    id="currentPassword"
                    name="currentPassword"
                    type="password"
                    value={values.currentPassword}
                    onChange={(e) => {
                      handleChange(e);
                      setPasswordVerified(false);
                    }}
                    className="input flex-1"
                  />
                  <button
                    id="check-password-profile"
                    data-testid="check-password-profile"
                    type="button"
                    onClick={() => handleCheckOldPassword(values.currentPassword)}
                    disabled={checkingPassword}
                    className="btn"
                  >
                    {checkingPassword ? 'Checking...' : 'Check'}
                  </button>
                </div>
                <ErrorMessage name="currentPassword" component="p" className="field-error" />
              </div>

              <div className="form-group">
                <label htmlFor="newPassword" className="label">New Password</label>
                <Field
                  id="newPassword"
                  name="newPassword"
                  type="password"
                  disabled={!passwordVerified}
                  className={passwordVerified ? 'input' : 'input field-readonly'}
                />
                <ErrorMessage name="newPassword" component="p" className="field-error" />
              </div>

              <div className="form-group">
                <label htmlFor="confirmPassword" className="label">Confirm New Password</label>
                <Field
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  disabled={!passwordVerified}
                  className={passwordVerified ? 'input' : 'input field-readonly'}
                />
                <ErrorMessage name="confirmPassword" component="p" className="field-error" />
              </div>

              <button
                id="update-password-profile"
                data-testid="update-password-profile"
                type="submit"
                disabled={!passwordVerified || isSaving}
                className="btn btn-primary btn-full"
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
