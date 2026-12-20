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
      setIsEditing(false);
      setStatusMessage('Profile updated successfully.');
    }
  };

  return (
    <section style={boxStyle}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <h2 style={{ fontSize: '20px', fontWeight: 'bold' }}>My Profile</h2>
        <div style={{ display: 'flex', gap: '8px' }}>
          {!isEditing && (
            <button
              id="edit-profile-btn"
              type="button"
              onClick={() => {
                setStatusMessage('');
                setNoChangeMessage('');
                setIsEditing(true);
              }}
              style={btnStyle}
            >
              Edit Profile
            </button>
          )}
          <Link to="/reset-password" style={btnStyle}>Reset Password</Link>
        </div>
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
          <Form noValidate>
            {isError && message && <p style={{ color: 'red', fontSize: '12px', marginBottom: '8px' }}>{message}</p>}
            {noChangeMessage && <p style={{ color: '#b45309', fontSize: '12px', marginBottom: '8px' }}>{noChangeMessage}</p>}
            {statusMessage && <p style={{ color: 'green', fontSize: '12px', marginBottom: '8px' }}>{statusMessage}</p>}

            <div style={{ marginBottom: '10px' }}>
              <label htmlFor="profile-email">Email (Read-only)</label>
              <Field id="profile-email" name="email" type="email" readOnly disabled style={{ ...inputStyle, background: '#f2f2f2' }} />
            </div>

            <div style={{ marginBottom: '10px' }}>
              <label htmlFor="profile-username">Username</label>
              <Field id="profile-username" name="username" type="text" readOnly={!isEditing} disabled={!isEditing} style={{ ...inputStyle, background: isEditing ? '#fff' : '#f2f2f2' }} />
              <ErrorMessage name="username" component="p" style={{ color: 'red', fontSize: '12px', marginTop: '2px' }} />
            </div>

            <div style={{ marginBottom: '12px' }}>
              <label htmlFor="profile-phone">Phone</label>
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
                style={{ ...inputStyle, background: isEditing ? '#fff' : '#f2f2f2' }}
              />
              <ErrorMessage name="phone" component="p" style={{ color: 'red', fontSize: '12px', marginTop: '2px' }} />
            </div>

            {isEditing && (
              <div style={{ display: 'flex', gap: '8px' }}>
                <button id="save-profile" data-testid="save-profile" type="submit" disabled={isSaving} style={btnStyle}>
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
                  style={btnStyle}
                >
                  Cancel
                </button>
              </div>
            )}
          </Form>
        )}
      </Formik>
    </section>
  );
};

export default Profile;
