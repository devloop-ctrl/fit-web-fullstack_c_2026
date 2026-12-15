// ============================================================
// Route: /login
// Login page. Steps: type details -> check them (Yup) -> send to server -> go to the right dashboard
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import { login, resetStatus } from '../features/UserSlice';
import { addToast } from '../features/ToastSlice';
import { LoginValidation } from '../validations/LoginValidation';
import ErrorBox from '../components/ErrorBox';

// ------------------------------------------------------------
// 2. Constants
// ------------------------------------------------------------
const EMPTY_FORM = { username: '', password: '' };
const labelClass = 'block text-xs font-medium text-slate-700 mb-1';
const inputClass = 'w-full px-3 py-2 text-xs flat-input';
const errorClass = 'text-[11px] text-red-600 mt-1';

// ------------------------------------------------------------
// 3. Login component
// ------------------------------------------------------------
const Login = () => {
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

  // Runs after Formik has checked the fields with LoginValidation
  const handleLogin = async (values) => {
    dispatch(resetStatus());

    // Step 1: send the details to the server (checked against the database)
    const result = await dispatch(login({ username: values.username.trim(), password: values.password }));

    if (login.fulfilled.match(result)) {
      // Step 2: welcome the user
      const user = result.payload;
      dispatch(addToast(`Welcome back, ${user.name || user.username}!`));

      // Step 3: go to the correct dashboard
      navigate(user.role === 'Admin' ? '/admin' : '/calculators', { replace: true });
    }
  };

  // --- Render ---
  return (
    <div className="max-w-sm mx-auto my-8 flat-box overflow-hidden">
      {/* ---------------- Title ---------------- */}
      <div className="p-4 border-b border-slate-200 bg-slate-50">
        <h1 className="font-bold text-sm text-slate-900">Account Login</h1>
        <p className="text-[11px] text-slate-500">Enter username or email and password to log in</p>
      </div>

      <Formik initialValues={EMPTY_FORM} validationSchema={LoginValidation} onSubmit={handleLogin}>
        <Form noValidate className="p-5 space-y-3">
          {/* ---------------- Error from the server ---------------- */}
          {isError && <ErrorBox message={message} />}

          {/* ---------------- Username ---------------- */}
          <div>
            <label htmlFor="username" className={labelClass}>Username or Email</label>
            <Field id="username" name="username" type="text" className={inputClass} />
            <ErrorMessage name="username" component="p" className={errorClass} />
          </div>

          {/* ---------------- Password ---------------- */}
          <div>
            <label htmlFor="password" className={labelClass}>Password</label>
            <Field id="password" name="password" type="password" className={inputClass} />
            <ErrorMessage name="password" component="p" className={errorClass} />
          </div>

          <Link to="/reset-password" className="block text-[11px] text-slate-500 hover:text-slate-900">
            Forgot password?
          </Link>

          {/* ---------------- Submit ---------------- */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flat-btn cursor-pointer"
          >
            {isLoading ? 'Authenticating...' : 'Log In'}
          </button>

          {/* ---------------- Link to register ---------------- */}
          <div className="text-center pt-2 text-xs text-slate-600 border-t border-slate-100">
            Don&apos;t have an account?
            <Link to="/register" className="text-slate-900 font-semibold underline ml-1">Register</Link>
          </div>
        </Form>
      </Formik>
    </div>
  );
};

export default Login;
