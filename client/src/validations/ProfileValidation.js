import * as yup from 'yup';

export const ProfileValidation = yup.object().shape({
  username: yup.string().trim().required('Username is required').min(3, 'Username must be at least 3 characters'),
  name: yup.string().trim(),
  phone: yup.string().trim(),
  password: yup.string().test('min-length', 'Password must be at least 6 characters', (val) => !val || val.length >= 6),
  confirmPassword: yup.string().when('password', {
    is: (val) => Boolean(val && val.length > 0),
    then: (schema) => schema.required('Please confirm your password').oneOf([yup.ref('password')], 'Passwords do not match'),
    otherwise: (schema) => schema.notRequired()
  })
});
