import * as yup from 'yup';

// Rules for the register form (the server checks them again)
export const RegisterValidation = yup.object().shape({
  username: yup.string().trim().required('Username is required').min(3, 'Username must be at least 3 characters'),
  email: yup.string().trim().required('Email is required').email('Enter a valid email'),
  phone: yup.string().trim().required('Phone number is required'),
  password: yup.string().required('Password is required').min(6, 'Password must be at least 6 characters'),
  repassword: yup.string().required('Please repeat the password').oneOf([yup.ref('password')], 'Passwords do not match')
});
