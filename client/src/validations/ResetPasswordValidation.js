import * as yup from 'yup';

// Rules for the reset password form
export const ResetPasswordValidation = yup.object().shape({
  email: yup.string().trim().required('Email is required').email('Enter a valid email')
});
