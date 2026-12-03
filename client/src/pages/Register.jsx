// ============================================================
// Route: /register
// Register page. Steps: type details -> check them (Yup) -> create account -> go to dashboard
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import { register, resetStatus } from '../features/UserSlice';
import { addToast } from '../features/ToastSlice';
import { RegisterValidation } from '../validations/RegisterValidation';
import ErrorBox from '../components/ErrorBox';

// ------------------------------------------------------------
// 2. Constants
// ------------------------------------------------------------
const EMPTY_FORM = { username: '', email: '', phone: '', password: '', repassword: '' };
const labelClass = 'block text-xs font-medium text-slate-700 mb-1';
const inputClass = 'w-full px-3 py-2 text-xs flat-input';
const errorClass = 'text-[11px] text-red-600 mt-1';

// ------------------------------------------------------------
// 3. Register component
// ------------------------------------------------------------
const Register = () => {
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

  // Runs after Formik has checked the fields with RegisterValidation
  const handleRegister = async (values) => {
    dispatch(resetStatus());

    // Step 1: create the account in the database
    const result = await dispatch(
      register({
        username: values.username.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
        password: values.password
      })
    );

    if (register.fulfilled.match(result)) {
      // Step 2: welcome the user and open the member dashboard
      const user = result.payload;
      dispatch(addToast(`Account registered successfully! Welcome, ${user.name || user.username}.`));
      navigate('/calculators', { replace: true });
    }
  };

  // --- Render ---
  return (
    <div className="max-w-sm mx-auto my-8 flat-box overflow-hidden">
      {/* ---------------- Title ---------------- */}
      <div className="p-4 border-b border-slate-200 bg-slate-50">
        <h1 className="font-bold text-sm text-slate-900">Create New Account</h1>
        <p className="text-[11px] text-slate-500">Join FitPulse with your personal details</p>
      </div>

      <Formik initialValues={EMPTY_FORM} validationSchema={RegisterValidation} onSubmit={handleRegister}>
        <Form noValidate className="p-5 space-y-2.5">
          {/* ---------------- Error from the server ---------------- */}
          {isError && <ErrorBox message={message} />}

          {/* ---------------- Username ---------------- */}
          <div>
            <label htmlFor="username" className={labelClass}>Username</label>
            <Field id="username" name="username" type="text" className={inputClass} />
            <ErrorMessage name="username" component="p" className={errorClass} />
          </div>

          {/* ---------------- Email ---------------- */}
          <div>
            <label htmlFor="email" className={labelClass}>Email Address</label>
            <Field id="email" name="email" type="email" className={inputClass} />
            <ErrorMessage name="email" component="p" className={errorClass} />
          </div>

          {/* ---------------- Phone ---------------- */}
          <div>
            <label htmlFor="phone" className={labelClass}>Phone Number</label>
            <Field id="phone" name="phone" type="tel" className={inputClass} />
            <ErrorMessage name="phone" component="p" className={errorClass} />
          </div>

          {/* ---------------- Passwords ---------------- */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="password" className={labelClass}>Password</label>
              <Field id="password" name="password" type="password" className={inputClass} />
              <ErrorMessage name="password" component="p" className={errorClass} />
            </div>
            <div>
              <label htmlFor="repassword" className={labelClass}>Repeat Password</label>
              <Field id="repassword" name="repassword" type="password" className={inputClass} />
              <ErrorMessage name="repassword" component="p" className={errorClass} />
            </div>
          </div>

          {/* ---------------- Submit ---------------- */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flat-btn cursor-pointer"
          >
            {isLoading ? 'Creating...' : 'Create Account'}
          </button>

          {/* ---------------- Link to login ---------------- */}
          <div className="text-center pt-2 text-xs text-slate-600 border-t border-slate-100">
            Already have an account?
            <Link to="/login" className="text-slate-900 font-semibold underline ml-1">Log in</Link>
          </div>
        </Form>
      </Formik>
    </div>
  );
};

export default Register;
