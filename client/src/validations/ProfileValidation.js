import * as yup from 'yup';

// Was the value changed? Trimmed and ignoring capital letters (the server uses the same test)
const isChanged = (newValue, oldValue) => (newValue || '').trim().toLowerCase() !== (oldValue || '').toLowerCase();

// A new username or email needs the current password
export const needsPassword = (values, user) =>
  isChanged(values.username, user.username) || isChanged(values.email, user.email);

// Rules for the Edit Profile form (the server checks them again).
// It needs the saved user, because the current password is only required
// when the username or email is being changed.
export const getProfileValidation = (user) =>
  yup.object().shape({
    username: yup.string().trim().required('Username is required').min(3, 'Username must be at least 3 characters'),
    name: yup.string().trim(),
    email: yup.string().trim().required('Email is required').email('Enter a valid email'),
    phone: yup.string().trim(),
    currentPassword: yup.string().when(['username', 'email'], {
      is: (username, email) => needsPassword({ username, email }, user),
      then: (schema) => schema.required('Enter your current password to change your username or email')
    })
  });
