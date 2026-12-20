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

  const navLinkClass = ({ isActive }) => (isActive ? 'btn btn-sm btn-primary' : 'btn btn-sm');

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
      <header className="site-header">
        <div className="nav-inner">
          <Link to="/admin/bills" className="nav-brand">FitPulse Admin</Link>

          <nav className="nav-links">
            <NavLink to="/admin/bills" className={navLinkClass}>Invoices</NavLink>
            <NavLink to="/admin/users" className={navLinkClass}>Users</NavLink>
            <NavLink to="/admin/tshirts" className={navLinkClass}>Inventory</NavLink>
            <NavLink to="/admin/records" className={navLinkClass}>Records</NavLink>
          </nav>

          <div className="nav-user">
            {showSearch && (
              <form onSubmit={handleSearch} className="nav-search">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search bills..."
                  aria-label="Search bills"
                  className="input input-sm"
                />
                <button id="search-header" type="submit" className="btn btn-sm">Search</button>
              </form>
            )}
            <Link to="/profile" className="btn btn-sm">{user.username}</Link>
            <button id="logout-header" onClick={handleLogout} className="btn btn-sm btn-cancel">Logout</button>
          </div>
        </div>
      </header>
    );
  }

  // Member navbar
  if (isLoggedIn) {
    return (
      <header className="site-header">
        <div className="nav-inner">
          <Link to="/calculators" className="nav-brand">FitPulse</Link>

          <nav className="nav-links">
            <NavLink to="/calculators" className={navLinkClass}>Calculators</NavLink>
            <NavLink to="/store" className={navLinkClass}>Store</NavLink>
            <NavLink to="/bills" className={navLinkClass}>Bills</NavLink>
            <NavLink to="/map" className={navLinkClass}>Map</NavLink>
            <NavLink to="/profile" className={navLinkClass}>Profile</NavLink>
            <NavLink to="/about" className={navLinkClass}>About</NavLink>
          </nav>

          <div className="nav-user">
            {showSearch && (
              <form onSubmit={handleSearch} className="nav-search">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search store..."
                  aria-label="Search"
                  className="input input-sm"
                />
                <button id="search-header" type="submit" className="btn btn-sm">Search</button>
              </form>
            )}
            <Link to="/cart" className="btn btn-sm">Cart ({cartCount})</Link>
            <Link to="/profile" className="btn btn-sm">{user.username}</Link>
            <button id="logout-header" onClick={handleLogout} className="btn btn-sm btn-cancel">Logout</button>
          </div>
        </div>
      </header>
    );
  }

  // Guest navbar
  return (
    <header className="site-header">
      <div className="nav-inner">
        <Link to="/" className="nav-brand">FitPulse</Link>

        <div className="nav-user">
          <Link to="/about" className="btn btn-sm">About</Link>
          <Link to="/login" className="btn btn-sm btn-primary">Sign In</Link>
          <Link to="/register" className="btn btn-sm">Register</Link>
        </div>
      </div>
    </header>
  );
};

export default Header;
