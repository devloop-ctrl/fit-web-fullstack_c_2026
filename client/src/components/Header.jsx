import { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { logout } from '../features/UserSlice';

// Renders the top navigation bar for Guest, Member, or Admin
const Header = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const user = useSelector((state) => state.user.user);
  const cartCount = useSelector((state) => state.store.cart.reduce((sum, item) => sum + item.qty, 0));
  const isLoggedIn = Boolean(user?.email);
  const [searchQuery, setSearchQuery] = useState('');
  const showSearch = pathname === '/store' || pathname === '/admin/bills';

  const barStyle = { background: '#fff', borderBottom: '1px solid #ccc', padding: '10px 16px' };
  const innerStyle = { maxWidth: '1100px', margin: '0 auto', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '10px' };
  const navStyle = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' };
  const linkStyle = ({ isActive }) => ({
    padding: '5px 10px',
    border: '1px solid #ccc',
    background: isActive ? '#ddd' : '#f8f8f8',
    color: '#111',
    textDecoration: 'none',
    fontSize: '13px',
    borderRadius: '3px',
    fontWeight: isActive ? 'bold' : 'normal'
  });
  const btnStyle = { border: '1px solid #333', background: '#eee', color: '#111', padding: '5px 10px', cursor: 'pointer', fontSize: '13px', borderRadius: '3px', textDecoration: 'none' };
  const inputStyle = { border: '1px solid #999', padding: '5px 8px', fontSize: '13px', background: '#fff' };

  const handleLogout = () => {
    dispatch(logout());
    navigate('/');
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `${pathname}?q=${encodeURIComponent(q)}` : pathname);
  };

  // Admin navbar
  if (isLoggedIn && user.role?.toLowerCase() === 'admin') {
    return (
      <header style={barStyle}>
        <div style={innerStyle}>
          <Link to="/admin/bills" style={{ fontWeight: 'bold', fontSize: '16px', color: '#111', textDecoration: 'none' }}>
            FitPulse Admin
          </Link>

          <nav style={navStyle}>
            <NavLink to="/admin/bills" style={linkStyle}>Invoices</NavLink>
            <NavLink to="/admin/users" style={linkStyle}>Users</NavLink>
            <NavLink to="/admin/tshirts" style={linkStyle}>Inventory</NavLink>
            <NavLink to="/admin/records" style={linkStyle}>Records</NavLink>
            <NavLink to="/admin/workouts/add" style={linkStyle}>Add Workout</NavLink>
            <NavLink to="/admin/workouts/update" style={linkStyle}>Edit Workout</NavLink>
            <NavLink to="/admin/workouts/delete" style={linkStyle}>Delete Workout</NavLink>
          </nav>

          <div style={navStyle}>
            {showSearch && (
              <form onSubmit={handleSearch} style={{ display: 'flex', gap: '4px' }}>
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search bills..."
                  aria-label="Search bills"
                  style={inputStyle}
                />
                <button id="search-header" type="submit" style={btnStyle}>Search</button>
              </form>
            )}
            <Link to="/admin/profile" style={btnStyle}>{user.username}</Link>
            <button id="logout-header" onClick={handleLogout} style={btnStyle}>Logout</button>
          </div>
        </div>
      </header>
    );
  }

  // Member navbar
  if (isLoggedIn) {
    return (
      <header style={barStyle}>
        <div style={innerStyle}>
          <Link to="/calculators" style={{ fontWeight: 'bold', fontSize: '16px', color: '#111', textDecoration: 'none' }}>
            FitPulse
          </Link>

          <nav style={navStyle}>
            <NavLink to="/calculators" style={linkStyle}>Calculators</NavLink>
            <NavLink to="/store" style={linkStyle}>Store</NavLink>
            <NavLink to="/bills" style={linkStyle}>Bills</NavLink>
            <NavLink to="/map" style={linkStyle}>Map</NavLink>
            <NavLink to="/workouts" style={linkStyle}>Select Workout</NavLink>
            <NavLink to="/profile" style={linkStyle}>Profile</NavLink>
            <NavLink to="/about" style={linkStyle}>About</NavLink>
          </nav>

          <div style={navStyle}>
            {showSearch && (
              <form onSubmit={handleSearch} style={{ display: 'flex', gap: '4px' }}>
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search store..."
                  aria-label="Search"
                  style={inputStyle}
                />
                <button id="search-header" type="submit" style={btnStyle}>Search</button>
              </form>
            )}
            <Link to="/cart" style={btnStyle}>Cart ({cartCount})</Link>
            <Link to="/profile" style={btnStyle}>{user.username}</Link>
            <button id="logout-header" onClick={handleLogout} style={btnStyle}>Logout</button>
          </div>
        </div>
      </header>
    );
  }

  // Guest navbar
  return (
    <header style={barStyle}>
      <div style={innerStyle}>
        <Link to="/" style={{ fontWeight: 'bold', fontSize: '16px', color: '#111', textDecoration: 'none' }}>
          FitPulse
        </Link>

        <div style={navStyle}>
          <Link to="/about" style={btnStyle}>About</Link>
          <Link to="/login" style={btnStyle}>Sign In</Link>
          <Link to="/register" style={btnStyle}>Register</Link>
        </div>
      </div>
    </header>
  );
};

export default Header;
