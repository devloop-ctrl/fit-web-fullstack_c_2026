import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import { register, resetStatus } from '../features/UserSlice';
import { RegistrationValidation } from '../validations/RegistrationValidation';

// Renders the registration page for creating a new member account
const Registration = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isLoading, isError, message } = useSelector((state) => state.user);

  const boxStyle = { background: '#fff', border: '1px solid #ccc', padding: '16px', maxWidth: '400px', margin: '32px auto', borderRadius: '4px' };
  const inputStyle = { border: '1px solid #999', padding: '6px 8px', width: '100%', marginTop: '4px', background: '#fff' };
  const btnStyle = { border: '1px solid #333', background: '#eee', color: '#111', padding: '7px 14px', width: '100%', cursor: 'pointer', borderRadius: '3px' };

  useEffect(() => {
    dispatch(resetStatus());
  }, [dispatch]);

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

  return (
    <div style={boxStyle}>
      <h1 style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '4px' }}>Create New Account</h1>
      <p style={{ fontSize: '12px', color: '#555', marginBottom: '12px' }}>Join FitPulse with your personal details</p>

      <Formik
        initialValues={{ username: '', email: '', phone: '', password: '', repassword: '' }}
        validationSchema={RegistrationValidation}
        onSubmit={handleRegister}
      >
        {({ values, setFieldValue }) => (
          <Form noValidate>
            {isError && message && (
              <div style={{ color: 'red', fontSize: '12px', marginBottom: '8px' }}>{message}</div>
            )}

            <div style={{ marginBottom: '10px' }}>
              <label htmlFor="username">Username</label>
              <Field id="username" name="username" type="text" style={inputStyle} />
              <ErrorMessage name="username" component="p" style={{ color: 'red', fontSize: '12px', marginTop: '2px' }} />
            </div>

            <div style={{ marginBottom: '10px' }}>
              <label htmlFor="email">Email Address</label>
              <Field id="email" name="email" type="email" style={inputStyle} />
              <ErrorMessage name="email" component="p" style={{ color: 'red', fontSize: '12px', marginTop: '2px' }} />
            </div>

            <div style={{ marginBottom: '10px' }}>
              <label htmlFor="phone">Phone Number</label>
              <input
                id="phone"
                name="phone"
                type="tel"
                inputMode="numeric"
                maxLength={8}
                value={values.phone}
                onChange={(e) => setFieldValue('phone', e.target.value.replace(/\D/g, ''))}
                placeholder="e.g. 91234567"
                style={inputStyle}
              />
              <ErrorMessage name="phone" component="p" style={{ color: 'red', fontSize: '12px', marginTop: '2px' }} />
            </div>

            <div style={{ marginBottom: '10px' }}>
              <label htmlFor="password">Password</label>
              <Field id="password" name="password" type="password" style={inputStyle} />
              <ErrorMessage name="password" component="p" style={{ color: 'red', fontSize: '12px', marginTop: '2px' }} />
            </div>

            <div style={{ marginBottom: '12px' }}>
              <label htmlFor="repassword">Repeat Password</label>
              <Field id="repassword" name="repassword" type="password" style={inputStyle} />
              <ErrorMessage name="repassword" component="p" style={{ color: 'red', fontSize: '12px', marginTop: '2px' }} />
            </div>

            <button id="register-registration" data-testid="register-registration" type="submit" disabled={isLoading} style={btnStyle}>
              {isLoading ? 'Creating...' : 'Create Account'}
            </button>

            <p style={{ textAlign: 'center', fontSize: '12px', marginTop: '12px' }}>
              Already have an account? <Link to="/login" style={{ textDecoration: 'underline' }}>Log in</Link>
            </p>
          </Form>
        )}
      </Formik>
    </div>
  );
};

export default Registration;
