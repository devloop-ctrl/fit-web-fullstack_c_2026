import * as yup from 'yup';

export const LoginValidation = yup.object().shape({
  email: yup.string().trim().required('Email is required').email('Enter a valid email'),
  password: yup.string().required('Password is required').min(6, 'Password must be at least 6 characters')
});
