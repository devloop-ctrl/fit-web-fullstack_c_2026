import * as yup from 'yup';

// Rules for the change password form (the server checks them again)
export const ChangePasswordValidation = yup.object().shape({
  currentPassword: yup.string().required('Current password is required'),
  newPassword: yup.string().required('New password is required').min(6, 'New password must be at least 6 characters'),
  confirmPassword: yup.string().required('Please confirm the new password').oneOf([yup.ref('newPassword')], 'New passwords do not match')
});
