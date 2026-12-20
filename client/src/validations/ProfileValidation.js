import * as yup from 'yup';

export const ProfileValidation = yup.object().shape({
  username: yup.string().trim().required('Username is required').min(3, 'Username must be at least 3 characters'),
  phone: yup
    .string()
    .trim()
    .required('Phone number is required')
    .matches(/^[79]\d{7}$/, 'Phone must be an 8-digit Omani number starting with 7 or 9')
});
