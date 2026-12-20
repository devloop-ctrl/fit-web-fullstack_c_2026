import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import { updateProfile, resetStatus } from '../../features/UserSlice';
import { ProfileValidation } from '../../validations/ProfileValidation';

// Admin edit profile page
const AdminEditProfile = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, isSaving, isError, message } = useSelector((state) => state.user);

  const [statusMessage, setStatusMessage] = useState('');
  const [noChangeMessage, setNoChangeMessage] = useState('');

  const boxStyle = { background: '#fff', border: '1px solid #ccc', padding: '16px', maxWidth: '460px', margin: '16px auto', borderRadius: '4px' };
  const inputStyle = { border: '1px solid #999', padding: '6px 8px', width: '100%', marginTop: '4px', background: '#fff' };
  const btnStyle = { border: '1px solid #333', background: '#eee', color: '#111', padding: '6px 14px', cursor: 'pointer', borderRadius: '3px', textDecoration: 'none' };

  useEffect(() => {
    dispatch(resetStatus());
  }, [dispatch]);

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
      setStatusMessage('Admin profile updated successfully.');
      navigate('/admin/profile');
    }
  };

  return (
    <section style={boxStyle}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <h2 style={{ fontSize: '20px', fontWeight: 'bold' }}>Edit Admin Profile</h2>
        <Link to="/admin/profile" style={btnStyle}>Back to Profile</Link>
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
        {({ values, setFieldValue }) => (
          <Form noValidate>
            {isError && message && <p style={{ color: 'red', fontSize: '12px', marginBottom: '8px' }}>{message}</p>}
            {noChangeMessage && <p style={{ color: '#b45309', fontSize: '12px', marginBottom: '8px' }}>{noChangeMessage}</p>}
            {statusMessage && <p style={{ color: 'green', fontSize: '12px', marginBottom: '8px' }}>{statusMessage}</p>}

            <div style={{ marginBottom: '10px' }}>
              <label htmlFor="admin-edit-email">Email (Read-only)</label>
              <Field id="admin-edit-email" name="email" type="email" readOnly disabled style={{ ...inputStyle, background: '#f2f2f2' }} />
            </div>

            <div style={{ marginBottom: '10px' }}>
              <label htmlFor="admin-edit-username">Username</label>
              <Field id="admin-edit-username" name="username" type="text" style={inputStyle} />
              <ErrorMessage name="username" component="p" style={{ color: 'red', fontSize: '12px', marginTop: '2px' }} />
            </div>

            <div style={{ marginBottom: '12px' }}>
              <label htmlFor="admin-edit-phone">Phone</label>
              <input
                id="admin-edit-phone"
                name="phone"
                type="tel"
                inputMode="numeric"
                maxLength={8}
                value={values.phone}
                onChange={(e) => setFieldValue('phone', e.target.value.replace(/\D/g, ''))}
                placeholder="e.g. 91234567"
                style={inputStyle}
              />
              <ErrorMessage name="phone" component="p" style={{ color: 'red', fontSize: '12px', marginTop: '2px' }} />
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button id="admin-save-profile" type="submit" disabled={isSaving} style={btnStyle}>
                {isSaving ? 'Saving...' : 'Save Changes'}
              </button>
              <Link to="/admin/profile" style={btnStyle}>Cancel</Link>
            </div>
          </Form>
        )}
      </Formik>
    </section>
  );
};

export default AdminEditProfile;
