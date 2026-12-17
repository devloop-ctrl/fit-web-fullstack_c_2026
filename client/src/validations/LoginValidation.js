import * as yup from 'yup';

export const LoginValidation = yup.object().shape({
  username: yup.string().trim().required('Username or email is required'),
  password: yup.string().required('Password is required').min(6, 'Password must be at least 6 characters')
});
