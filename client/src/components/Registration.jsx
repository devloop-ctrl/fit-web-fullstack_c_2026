import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import { register, resetStatus } from '../features/UserSlice';
import { RegistrationValidation } from '../validations/RegistrationValidation';

// Renders the registration page for creating a new member account
const Registration = () => {
  // _________
  // REDUX & EFFECTS (Read auth state and clear old messages on mount)
  // _________
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isLoading, isError, message } = useSelector((state) => state.user);

  useEffect(() => {
    dispatch(resetStatus());
  }, [dispatch]);

  // _________
  // HANDLERS (Create new member account and navigate to dashboard)
  // _________
  // Submits registration details and redirects to Login on success
  const handleRegister = async (values) => {
    dispatch(resetStatus());
    const result = await dispatch(
      register({
        username: values.username.trim(),
        email: values.email.trim().toLowerCase(),
        phone: values.phone.trim(),
        password: values.password
      })
    );

    if (register.fulfilled.match(result)) {
      navigate('/login', {
        replace: true,
        state: { successMessage: 'Registration successful. Please log in.' }
      });
    }
  };

  // _________
  // RENDER (Registration form card)
  // _________
  return (
    <div className="max-w-sm mx-auto my-8 flat-box overflow-hidden">
      <div className="p-4 border-b border-slate-200 bg-slate-50">
        <h1 className="font-bold text-sm text-slate-900">Create New Account</h1>
        <p className="text-[11px] text-slate-500">Join FitPulse with your personal details</p>
      </div>

      {/* [FORM: Registration] */}
      {/* Add validation: edit Yup schema */}
      <Formik
        initialValues={{ username: '', email: '', phone: '', password: '', repassword: '' }}
        validationSchema={RegistrationValidation}
        onSubmit={handleRegister}
      >
        {({ values, setFieldValue }) => (
          <Form noValidate className="p-5 space-y-2.5">
          {isError && message && (
        <div className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">{message}</div>
      )}

          <div>
            <label htmlFor="username" className="block text-xs font-medium text-slate-700 mb-1">
              Username
            </label>
            <Field id="username" name="username" type="text" className="w-full px-3 py-2 text-xs flat-input" />
            <ErrorMessage name="username" component="p" className="text-[11px] text-red-600 mt-1" />
          </div>

          <div>
            <label htmlFor="email" className="block text-xs font-medium text-slate-700 mb-1">
              Email Address
            </label>
            <Field id="email" name="email" type="email" className="w-full px-3 py-2 text-xs flat-input" />
            <ErrorMessage name="email" component="p" className="text-[11px] text-red-600 mt-1" />
          </div>

          <div>
            <label htmlFor="phone" className="block text-xs font-medium text-slate-700 mb-1">
              Phone Number
            </label>
            <input
              id="phone"
              name="phone"
              type="tel"
              inputMode="numeric"
              maxLength={8}
              value={values.phone}
              onChange={(e) => setFieldValue('phone', e.target.value.replace(/\D/g, ''))}
              placeholder="e.g. 91234567"
              className="w-full px-3 py-2 text-xs flat-input"
            />
            <ErrorMessage name="phone" component="p" className="text-[11px] text-red-600 mt-1" />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="password" className="block text-xs font-medium text-slate-700 mb-1">
                Password
              </label>
              <Field id="password" name="password" type="password" className="w-full px-3 py-2 text-xs flat-input" />
              <ErrorMessage name="password" component="p" className="text-[11px] text-red-600 mt-1" />
            </div>
            <div>
              <label htmlFor="repassword" className="block text-xs font-medium text-slate-700 mb-1">
                Repeat Password
              </label>
              <Field id="repassword" name="repassword" type="password" className="w-full px-3 py-2 text-xs flat-input" />
              <ErrorMessage name="repassword" component="p" className="text-[11px] text-red-600 mt-1" />
            </div>
          </div>

          {/* [BUTTON: register-registration] */}
          {/* Change color: edit Tailwind class */}
          {/* Disable button: edit disabled={} */}
          <button
            id="register-registration"
            data-testid="register-registration"
            type="submit"
            disabled={isLoading}
            className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flat-btn cursor-pointer"
          >
            {isLoading ? 'Creating...' : 'Create Account'}
          </button>

          <div className="text-center pt-2 text-xs text-slate-600 border-t border-slate-100">
            Already have an account?
            <Link to="/login" className="text-slate-900 font-semibold underline ml-1">Log in</Link>
          </div>
          </Form>
        )}
      </Formik>
    </div>
  );
};

export default Registration;

/*
  =============================================================================
  CONNECTED PAGES & FILES FOR Registration.jsx (/register)
  =============================================================================
  - client/src/App.jsx                               : Defines the /register route.
  - client/src/features/UserSlice.js                 : Dispatches register() and resetStatus().
  - client/src/validations/RegistrationValidation.js : Yup validation schema for registration fields & password.
  - client/src/components/Login.jsx                  : Redirect target after successful registration (/login).
  - server/index.js                                  : API route POST /api/auth/register.
  - server/models/Users.js                           : MongoDB schema for users.
*/
