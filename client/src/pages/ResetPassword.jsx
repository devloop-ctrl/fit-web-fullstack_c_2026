// ============================================================
// Route: /reset-password
// Reset password page. Steps: type email -> check it (Yup) -> server sends instructions -> back to login
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import { resetPassword, resetStatus } from '../features/UserSlice';
import { addToast } from '../features/ToastSlice';
import { ResetPasswordValidation } from '../validations/ResetPasswordValidation';
import ErrorBox from '../components/ErrorBox';

// ------------------------------------------------------------
// 2. Constants
// ------------------------------------------------------------
const labelClass = 'block text-xs font-medium text-slate-700 mb-1';
const inputClass = 'w-full px-3 py-2 text-xs flat-input';
const errorClass = 'text-[11px] text-red-600 mt-1';

// ------------------------------------------------------------
// 3. ResetPassword component
// ------------------------------------------------------------
const ResetPassword = () => {
  // --- Data from Redux ---
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isLoading, isError, message } = useSelector((state) => state.user);

  // --- Effects ---
  // Clear old messages when the page opens
  useEffect(() => {
    dispatch(resetStatus());
  }, [dispatch]);

  // --- Functions ---

  // Runs after Formik has checked the email with ResetPasswordValidation
  const handleReset = async (values) => {
    dispatch(resetStatus());

    // Step 1: ask the server to send the instructions
    const result = await dispatch(resetPassword(values.email.trim()));

    if (resetPassword.fulfilled.match(result)) {
      // Step 2: show the server message and go back to login
      dispatch(addToast(result.payload));
      navigate('/login');
    }
  };

  // --- Render ---
  return (
    <div className="max-w-sm mx-auto my-8 flat-box overflow-hidden">
      {/* ---------------- Title ---------------- */}
      <div className="p-4 border-b border-slate-200 bg-slate-50">
        <h1 className="font-bold text-sm text-slate-900">Reset Password</h1>
        <p className="text-[11px] text-slate-500">Enter your email to receive a recovery link</p>
      </div>

      <Formik initialValues={{ email: '' }} validationSchema={ResetPasswordValidation} onSubmit={handleReset}>
        <Form noValidate className="p-5 space-y-3">
          {/* ---------------- Error from the server ---------------- */}
          {isError && <ErrorBox message={message} />}

          {/* ---------------- Email ---------------- */}
          <div>
            <label htmlFor="email" className={labelClass}>Email Address</label>
            <Field id="email" name="email" type="email" className={inputClass} />
            <ErrorMessage name="email" component="p" className={errorClass} />
          </div>

          {/* ---------------- Submit ---------------- */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flat-btn cursor-pointer"
          >
            {isLoading ? 'Sending...' : 'Send Reset Instructions'}
          </button>

          {/* ---------------- Link to login ---------------- */}
          <div className="text-center pt-2 text-xs text-slate-600 border-t border-slate-100">
            Remember password?
            <Link to="/login" className="text-slate-900 font-semibold underline ml-1">Back to Login</Link>
          </div>
        </Form>
      </Formik>
    </div>
  );
};

export default ResetPassword;
