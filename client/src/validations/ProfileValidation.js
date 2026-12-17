import * as yup from 'yup';

export const ProfileValidation = yup.object().shape({
  username: yup.string().trim().required('Username is required').min(3, 'Username must be at least 3 characters'),
  name: yup.string().trim().required('Full name is required'),
  phone: yup.string().trim().required('Phone number is required')
});
