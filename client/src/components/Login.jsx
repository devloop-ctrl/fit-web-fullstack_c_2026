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

  const boxStyle = { background: '#fff', border: '1px solid #ccc', padding: '16px', maxWidth: '380px', margin: '32px auto', borderRadius: '4px' };
  const inputStyle = { border: '1px solid #999', padding: '6px 8px', width: '100%', marginTop: '4px', background: '#fff' };
  const btnStyle = { border: '1px solid #333', background: '#eee', color: '#111', padding: '7px 14px', width: '100%', cursor: 'pointer', borderRadius: '3px' };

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
    <div style={boxStyle}>
      <h1 style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '4px' }}>Account Login</h1>
      <p style={{ fontSize: '12px', color: '#555', marginBottom: '12px' }}>Sign in with your email and password</p>

      <Formik
        initialValues={{ email: '', password: '' }}
        validationSchema={LoginValidation}
        onSubmit={handleLogin}
      >
        <Form noValidate>
          {successMessage && (
            <p style={{ color: 'green', fontSize: '12px', marginBottom: '8px' }}>{successMessage}</p>
          )}
          {isError && message && (
            <div style={{ color: 'red', fontSize: '12px', marginBottom: '8px' }}>{message}</div>
          )}

          <div style={{ marginBottom: '10px' }}>
            <label htmlFor="email">Email Address</label>
            <Field id="email" name="email" type="email" style={inputStyle} />
            <ErrorMessage name="email" component="p" style={{ color: 'red', fontSize: '12px', marginTop: '2px' }} />
          </div>

          <div style={{ marginBottom: '12px' }}>
            <label htmlFor="password">Password</label>
            <Field id="password" name="password" type="password" style={inputStyle} />
            <ErrorMessage name="password" component="p" style={{ color: 'red', fontSize: '12px', marginTop: '2px' }} />
          </div>

          <button id="login-submit" data-testid="login-submit" type="submit" disabled={isLoading} style={btnStyle}>
            {isLoading ? 'Signing in...' : 'Log In'}
          </button>

          <p style={{ textAlign: 'center', fontSize: '12px', marginTop: '12px' }}>
            Don't have an account? <Link to="/register" style={{ textDecoration: 'underline' }}>Register</Link>
          </p>
        </Form>
      </Formik>
    </div>
  );
};

export default Login;
