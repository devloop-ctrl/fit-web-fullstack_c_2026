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
    <div className="page-narrow">
      <div className="section">
        <h1 className="page-title">Create New Account</h1>
        <p className="muted-text mb-md">Join FitPulse with your personal details</p>

        <Formik
          initialValues={{ username: '', email: '', phone: '', password: '', repassword: '' }}
          validationSchema={RegistrationValidation}
          onSubmit={handleRegister}
        >
          {({ values, setFieldValue }) => (
            <Form noValidate>
              {isError && message && <div className="error-msg">{message}</div>}

              <div className="form-group">
                <label htmlFor="username" className="label">Username</label>
                <Field id="username" name="username" type="text" className="input" />
                <ErrorMessage name="username" component="p" className="field-error" />
              </div>

              <div className="form-group">
                <label htmlFor="email" className="label">Email Address</label>
                <Field id="email" name="email" type="email" className="input" />
                <ErrorMessage name="email" component="p" className="field-error" />
              </div>

              <div className="form-group">
                <label htmlFor="phone" className="label">Phone Number</label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={8}
                  value={values.phone}
                  onChange={(e) => setFieldValue('phone', e.target.value.replace(/\D/g, ''))}
                  placeholder="e.g. 91234567"
                  className="input"
                />
                <ErrorMessage name="phone" component="p" className="field-error" />
              </div>

              <div className="form-group">
                <label htmlFor="password" className="label">Password</label>
                <Field id="password" name="password" type="password" className="input" />
                <ErrorMessage name="password" component="p" className="field-error" />
              </div>

              <div className="form-group">
                <label htmlFor="repassword" className="label">Repeat Password</label>
                <Field id="repassword" name="repassword" type="password" className="input" />
                <ErrorMessage name="repassword" component="p" className="field-error" />
              </div>

              <button id="register-registration" data-testid="register-registration" type="submit" disabled={isLoading} className="btn btn-primary">
                {isLoading ? 'Creating...' : 'Create Account'}
              </button>

              <p className="mt-md muted-text">
                Already have an account? <Link to="/login">Log in</Link>
              </p>
            </Form>
          )}
        </Formik>
      </div>
    </div>
  );
};

export default Registration;
