import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import { login, resetStatus } from '../features/UserSlice';
import { LoginValidation } from '../validations/LoginValidation';

const Login = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isLoading, isError, message } = useSelector((state) => state.user);

  useEffect(() => {
    dispatch(resetStatus());
  }, [dispatch]);

  const handleLogin = async (values) => {
    const result = await dispatch(
      login({ username: values.username, password: values.password })
    );

    if (login.fulfilled.match(result)) {
      const role = result.payload.user.role;
      navigate(role === 'admin' ? '/admin' : '/calculators');
    }
  };

  return (
    <div className="max-w-sm mx-auto my-8">
      <h1>Account Login</h1>

      <Formik
        initialValues={{ username: '', password: '' }}
        validationSchema={LoginValidation}
        onSubmit={handleLogin}
      >
        <Form className="space-y-3">
          {isError && <p className="text-red-600">{message}</p>}

          <div>
            <label>Username or Email</label>
            <Field name="username" type="text" className="w-full border p-2" />
            <ErrorMessage name="username" component="p" className="text-red-600" />
          </div>

          <div>
            <label>Password</label>
            <Field name="password" type="password" className="w-full border p-2" />
            <ErrorMessage name="password" component="p" className="text-red-600" />
          </div>

          <button type="submit" disabled={isLoading} className="w-full bg-black text-white p-2">
            {isLoading ? 'Loading...' : 'Log In'}
          </button>

          <p>
            Don&apos;t have an account? <Link to="/register">Register</Link>
          </p>
        </Form>
      </Formik>
    </div>
  );
};

export default Login;
