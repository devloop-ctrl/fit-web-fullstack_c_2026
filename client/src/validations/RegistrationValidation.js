import * as yup from 'yup';

export const RegistrationValidation = yup.object().shape({
  username: yup
    .string()
    .trim()
    .required('Username is required')
    .min(3, 'Username must be at least 3 characters')
    .matches(/^[A-Za-z\s]+$/, 'Username must contain letters only'),
  email: yup.string().trim().required('Email is required').email('Enter a valid email'),
  phone: yup
    .string()
    .trim()
    .required('Phone number is required')
    .matches(/^[79]\d{7}$/, 'Phone must be an 8-digit Omani number starting with 7 or 9'),
  password: yup.string().required('Password is required').min(6, 'Password must be at least 6 characters'),
  repassword: yup.string().required('Please repeat the password').oneOf([yup.ref('password')], 'Passwords do not match')
});
