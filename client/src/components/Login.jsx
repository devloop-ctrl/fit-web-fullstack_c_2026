import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import { login, resetStatus } from '../features/UserSlice';
import { LoginValidation } from '../validations/LoginValidation';

// Renders the login page (email and password only)
const Login = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const successMessage = location.state?.successMessage || '';
  const { isLoading, isError, message } = useSelector((state) => state.user);

  useEffect(() => {
    dispatch(resetStatus());
  }, [dispatch]);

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

  return (
    <div className="page-narrow">
      <div className="section">
        <h1 className="page-title">Account Login</h1>
        <p className="muted-text mb-md">Sign in with your email and password</p>

        <Formik
          initialValues={{ email: '', password: '' }}
          validationSchema={LoginValidation}
          onSubmit={handleLogin}
        >
          <Form noValidate>
            {successMessage && <p className="success-msg">{successMessage}</p>}
            {isError && message && <div className="error-msg">{message}</div>}

            <div className="form-group">
              <label htmlFor="email" className="label">Email Address</label>
              <Field id="email" name="email" type="email" className="input" />
              <ErrorMessage name="email" component="p" className="field-error" />
            </div>

            <div className="form-group">
              <label htmlFor="password" className="label">Password</label>
              <Field id="password" name="password" type="password" className="input" />
              <ErrorMessage name="password" component="p" className="field-error" />
            </div>

            <button id="login-submit" data-testid="login-submit" type="submit" disabled={isLoading} className="btn btn-primary">
              {isLoading ? 'Signing in...' : 'Log In'}
            </button>

            <p className="mt-md muted-text">
              Don't have an account? <Link to="/register">Register</Link>
            </p>
          </Form>
        </Formik>
      </div>
    </div>
  );
};

export default Login;
