import { Link } from 'react-router-dom';

// Public landing page
const Home = () => {
  return (
    <div className="page-medium">
      <div className="section text-center">
        <h1 className="page-title">FitPulse Health & Fitness Platform</h1>
        <p className="muted-text mb-md">
          Personal health and weight tracking and training apparel. Sign in to access the services.
        </p>

        <div className="row-center">
          <Link to="/login" className="btn btn-primary">Sign In to Access Services</Link>
          <Link to="/register" className="btn">Register New Account</Link>
          <Link to="/about" className="btn">About Project</Link>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3>Personal Health & Weight Management</h3>
          <p className="muted-text">
            Calculate BMI, daily calorie targets, and activity steps. Every record is privately stored under your account.
          </p>
        </div>

        <div className="card">
          <h3>Training T-Shirt Store & Cart</h3>
          <p className="muted-text">
            Explore workout apparel, manage your cart, and complete orders with invoice tracking.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Home;
