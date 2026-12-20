import { Link } from 'react-router-dom';

// Public landing page
const Home = () => {
  const boxStyle = { background: '#fff', border: '1px solid #ccc', padding: '16px', marginBottom: '16px', borderRadius: '4px' };
  const btnStyle = { border: '1px solid #333', background: '#eee', color: '#111', padding: '7px 14px', textDecoration: 'none', borderRadius: '3px', display: 'inline-block' };

  return (
    <div style={{ maxWidth: '800px', margin: '16px auto' }}>
      <div style={{ ...boxStyle, textAlign: 'center', padding: '24px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '8px' }}>
          FitPulse Health & Fitness Platform
        </h1>
        <p style={{ color: '#555', marginBottom: '16px' }}>
          Personal health and weight tracking and training apparel. Sign in to access the services.
        </p>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <Link to="/login" style={btnStyle}>Sign In to Access Services</Link>
          <Link to="/register" style={btnStyle}>Register New Account</Link>
          <Link to="/about" style={btnStyle}>About Project</Link>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px' }}>
        <div style={boxStyle}>
          <h3 style={{ fontWeight: 'bold', marginBottom: '6px' }}>Personal Health & Weight Management</h3>
          <p style={{ fontSize: '13px', color: '#555' }}>
            Calculate BMI, daily calorie targets, and activity steps. Every record is privately stored under your account.
          </p>
        </div>

        <div style={boxStyle}>
          <h3 style={{ fontWeight: 'bold', marginBottom: '6px' }}>Training T-Shirt Store & Cart</h3>
          <p style={{ fontSize: '13px', color: '#555' }}>
            Explore workout apparel, manage your cart, and complete orders with invoice tracking.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Home;
