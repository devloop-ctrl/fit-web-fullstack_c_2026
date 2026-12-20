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
    <section className="page-narrow">
      <div className="section">
        <div className="row-between mb-md">
          <h2 className="page-title">My Profile</h2>
          <div className="row">
            {!isEditing && (
              <button
                id="edit-profile-btn"
                type="button"
                onClick={() => {
                  setStatusMessage('');
                  setNoChangeMessage('');
                  setIsEditing(true);
                }}
                className="btn btn-sm btn-edit"
              >
                Edit Profile
              </button>
            )}
            <Link to="/reset-password" className="btn btn-sm">Reset Password</Link>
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
              {isError && message && <p className="error-msg">{message}</p>}
              {noChangeMessage && <p className="info-msg">{noChangeMessage}</p>}
              {statusMessage && <p className="success-msg">{statusMessage}</p>}

              <div className="form-group">
                <label htmlFor="profile-email" className="label">Email (Read-only)</label>
                <Field id="profile-email" name="email" type="email" readOnly disabled className="input field-readonly" />
              </div>

              <div className="form-group">
                <label htmlFor="profile-username" className="label">Username</label>
                <Field
                  id="profile-username"
                  name="username"
                  type="text"
                  readOnly={!isEditing}
                  disabled={!isEditing}
                  className={isEditing ? 'input' : 'input field-readonly'}
                />
                <ErrorMessage name="username" component="p" className="field-error" />
              </div>

              <div className="form-group">
                <label htmlFor="profile-phone" className="label">Phone</label>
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
                  className={isEditing ? 'input' : 'input field-readonly'}
                />
                <ErrorMessage name="phone" component="p" className="field-error" />
              </div>

              {isEditing && (
                <div className="form-actions">
                  <button id="save-profile" data-testid="save-profile" type="submit" disabled={isSaving} className="btn btn-primary">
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
                    className="btn btn-cancel"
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
