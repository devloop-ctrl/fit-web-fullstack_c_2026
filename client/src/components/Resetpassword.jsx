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

  const boxStyle = { background: '#fff', border: '1px solid #ccc', padding: '16px', maxWidth: '460px', margin: '16px auto', borderRadius: '4px' };
  const inputStyle = { border: '1px solid #999', padding: '6px 8px', width: '100%', marginTop: '4px', background: '#fff' };
  const btnStyle = { border: '1px solid #333', background: '#eee', color: '#111', padding: '6px 14px', cursor: 'pointer', borderRadius: '3px', textDecoration: 'none' };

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
    <section style={boxStyle}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <h2 style={{ fontSize: '20px', fontWeight: 'bold' }}>Reset Password</h2>
        <Link to={user?.role?.toLowerCase() === 'admin' ? '/admin/profile' : '/profile'} style={btnStyle}>Back to Profile</Link>
      </div>

      <Formik
        initialValues={{ currentPassword: '', newPassword: '', confirmPassword: '' }}
        validationSchema={ChangePasswordValidation}
        onSubmit={handlePasswordSubmit}
      >
        {({ values, handleChange }) => (
          <Form noValidate>
            {passwordError && <p style={{ color: 'red', fontSize: '12px', marginBottom: '8px' }}>{passwordError}</p>}
            {passwordSuccess && <p style={{ color: 'green', fontSize: '12px', marginBottom: '8px' }}>{passwordSuccess}</p>}

            <div style={{ marginBottom: '10px' }}>
              <label htmlFor="currentPassword">Old Password</label>
              <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                <input
                  id="currentPassword"
                  name="currentPassword"
                  type="password"
                  value={values.currentPassword}
                  onChange={(e) => {
                    handleChange(e);
                    setPasswordVerified(false);
                  }}
                  style={{ ...inputStyle, marginTop: 0 }}
                />
                <button
                  id="check-password-profile"
                  data-testid="check-password-profile"
                  type="button"
                  onClick={() => handleCheckOldPassword(values.currentPassword)}
                  disabled={checkingPassword}
                  style={btnStyle}
                >
                  {checkingPassword ? 'Checking...' : 'Check'}
                </button>
              </div>
              <ErrorMessage name="currentPassword" component="p" style={{ color: 'red', fontSize: '12px', marginTop: '2px' }} />
            </div>

            <div style={{ marginBottom: '10px' }}>
              <label htmlFor="newPassword">New Password</label>
              <Field id="newPassword" name="newPassword" type="password" disabled={!passwordVerified} style={{ ...inputStyle, background: passwordVerified ? '#fff' : '#f2f2f2' }} />
              <ErrorMessage name="newPassword" component="p" style={{ color: 'red', fontSize: '12px', marginTop: '2px' }} />
            </div>

            <div style={{ marginBottom: '12px' }}>
              <label htmlFor="confirmPassword">Confirm New Password</label>
              <Field id="confirmPassword" name="confirmPassword" type="password" disabled={!passwordVerified} style={{ ...inputStyle, background: passwordVerified ? '#fff' : '#f2f2f2' }} />
              <ErrorMessage name="confirmPassword" component="p" style={{ color: 'red', fontSize: '12px', marginTop: '2px' }} />
            </div>

            <button
              id="update-password-profile"
              data-testid="update-password-profile"
              type="submit"
              disabled={!passwordVerified || isSaving}
              style={{ ...btnStyle, width: '100%' }}
            >
              {isSaving ? 'Updating...' : 'Update Password'}
            </button>
          </Form>
        )}
      </Formik>
    </section>
  );
};

export default Resetpassword;
