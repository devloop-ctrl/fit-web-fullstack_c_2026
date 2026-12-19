import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import { login, resetStatus } from '../features/UserSlice';
import { LoginValidation } from '../validations/LoginValidation';

// Renders the login page (email only) and handles role-based redirect after sign in
const Login = () => {
  // _________
  // REDUX & EFFECTS (Read auth state and reset old messages on mount)
  // _________
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const successMessage = location.state?.successMessage || '';
  const { isLoading, isError, message } = useSelector((state) => state.user);

  useEffect(() => {
    dispatch(resetStatus());
  }, [dispatch]);

  // _________
  // HANDLERS (Submit email + password and redirect by role)
  // _________
  // Dispatches email login credentials and navigates to Admin or Member dashboard
  const handleLogin = async (values) => {
    dispatch(resetStatus());
    const result = await dispatch(
      login({ email: values.email.trim().toLowerCase(), password: values.password })
    );

    if (login.fulfilled.match(result)) {
      const user = result.payload.user;
      navigate(user.role?.toLowerCase() === 'admin' ? '/admin/bills' : '/calculators', { replace: true });
    }
  };

  // _________
  // RENDER (Email-only login form card)
  // _________
  return (
    <div className="max-w-sm mx-auto my-8 flat-box overflow-hidden">
      <div className="p-4 border-b border-slate-200 bg-slate-50">
        <h1 className="font-bold text-sm text-slate-900">Account Login</h1>
        <p className="text-[11px] text-slate-500">Enter your email address and password to log in</p>
      </div>

      {/* [FORM: Login] */}
      {/* Add validation: edit Yup schema */}
      <Formik
        initialValues={{ email: '', password: '' }}
        validationSchema={LoginValidation}
        onSubmit={handleLogin}
      >
        <Form noValidate className="p-5 space-y-3">
          {successMessage && !isError && (
            <p className="p-2.5 bg-emerald-50 border border-emerald-200 rounded text-xs text-emerald-800">
              {successMessage}
            </p>
          )}

          {isError && message && (
        <div className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">{message}</div>
      )}

          <div>
            <label htmlFor="email" className="block text-xs font-medium text-slate-700 mb-1">
              Email Address
            </label>
            <Field id="email" name="email" type="email" placeholder="you@example.com" className="w-full px-3 py-2 text-xs flat-input" />
            <ErrorMessage name="email" component="p" className="text-[11px] text-red-600 mt-1" />
          </div>

          <div>
            <label htmlFor="password" className="block text-xs font-medium text-slate-700 mb-1">
              Password
            </label>
            <Field id="password" name="password" type="password" className="w-full px-3 py-2 text-xs flat-input" />
            <ErrorMessage name="password" component="p" className="text-[11px] text-red-600 mt-1" />
          </div>

          {/* [BUTTON: login-login] */}
          {/* Change color: edit Tailwind class */}
          {/* Disable button: edit disabled={} */}
          <button
            id="login-login"
            data-testid="login-login"
            type="submit"
            disabled={isLoading}
            className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flat-btn cursor-pointer"
          >
            {isLoading ? 'Authenticating...' : 'Log In'}
          </button>

          <div className="text-center pt-2 text-xs text-slate-600 border-t border-slate-100 space-y-1">
            <p>
              Don't have an account?
              <Link to="/register" className="text-slate-900 font-semibold underline ml-1">Register</Link>
            </p>
            <p>
              <Link to="/about" className="text-slate-500 hover:text-slate-900 underline">About FitPulse</Link>
            </p>
          </div>
        </Form>
      </Formik>
    </div>
  );
};

export default Login;

/*
  =============================================================================
  CONNECTED PAGES & FILES FOR Login.jsx (/login)
  =============================================================================
  - client/src/App.jsx                        : Defines the /login route.
  - client/src/features/UserSlice.js          : Dispatches login() and resetStatus().
  - client/src/validations/LoginValidation.js : Yup validation schema for email & password.
  - client/src/components/Registration.jsx    : Linked via "Register" (/register) and receives successMessage state.
  - client/src/components/Calculators.jsx     : Redirect target for Member users after login (/calculators).
  - client/src/components/admin/Dashboard.jsx : Redirect target for Admin users after login (/admin).
  - server/index.js                           : API route POST /api/auth/login.
*/
