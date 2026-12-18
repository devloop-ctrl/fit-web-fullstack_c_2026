import { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  FaFileInvoiceDollar, FaUsers, FaDumbbell, FaTshirt, FaNotesMedical, FaWeight, FaUser,
  FaBolt, FaShieldAlt, FaSignOutAlt, FaSignInAlt, FaShoppingCart, FaUserPlus, FaInfoCircle, FaSearch, FaChartBar
} from 'react-icons/fa';
import { logout } from '../features/UserSlice';
import Avatar from './Avatar';

// Renders the top navigation bar for Guest, Member, or Admin
const Header = () => {
  // _________
  // STATE & REDUX (Logged-in user, cart badge count, and navbar search input)
  // _________
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const user = useSelector((state) => state.user.user);
  const cartCount = useSelector((state) => state.store.cart.reduce((sum, item) => sum + item.qty, 0));
  const isLoggedIn = Boolean(user?.email);
  const [searchQuery, setSearchQuery] = useState('');
  // Search pages: edit allowed paths
  const showSearch = pathname === '/store' || pathname === '/workouts' || pathname === '/admin/bills';

  // _________
  // HANDLERS (Logout and navbar store search)
  // _________
  // Logs out the current user and redirects to the home page
  const handleLogout = () => {
    dispatch(logout());
    navigate('/');
  };

  // Navigates to the current page with the ?q= search query
  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `${pathname}?q=${encodeURIComponent(q)}` : pathname);
  };

  // _________
  // RENDER: ADMIN NAVBAR (Shown when logged-in user has role === 'Admin')
  // _________
  if (isLoggedIn && user.role?.toLowerCase() === 'admin') {
    return (
      <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-30 shadow-md">
        <div className="max-w-6xl mx-auto px-4 h-14 flex flex-nowrap items-center justify-between gap-2 overflow-x-auto">
          <Link to="/admin" className="shrink-0 flex items-center space-x-2 select-none">
            <div className="w-8 h-8 bg-amber-500 text-black flex items-center justify-center rounded">
              <FaShieldAlt className="text-sm" />
            </div>
            <div className="text-base font-extrabold tracking-tight text-white whitespace-nowrap">
              FitPulse <span className="text-amber-400 font-semibold text-xs uppercase ml-1">Admin</span>
            </div>
          </Link>

          {/* [NAV: Admin Links] */}
          <nav className="flex flex-nowrap items-center space-x-1 shrink-0">
            <NavLink to="/admin/bills" className={({ isActive }) => `px-3 py-1.5 text-xs font-semibold flat-btn inline-flex items-center gap-1.5 ${isActive ? 'bg-amber-500 text-black' : 'text-slate-300 hover:text-white hover:bg-slate-800'}`}>
              <FaFileInvoiceDollar className="text-[11px]" />Invoices
            </NavLink>
            <NavLink to="/admin/users" className={({ isActive }) => `px-3 py-1.5 text-xs font-semibold flat-btn inline-flex items-center gap-1.5 ${isActive ? 'bg-amber-500 text-black' : 'text-slate-300 hover:text-white hover:bg-slate-800'}`}>
              <FaUsers className="text-[11px]" />Users
            </NavLink>
            <NavLink to="/admin/workouts" className={({ isActive }) => `px-3 py-1.5 text-xs font-semibold flat-btn inline-flex items-center gap-1.5 ${isActive ? 'bg-amber-500 text-black' : 'text-slate-300 hover:text-white hover:bg-slate-800'}`}>
              <FaDumbbell className="text-[11px]" />Workouts
            </NavLink>
            <NavLink to="/admin/tshirts" className={({ isActive }) => `px-3 py-1.5 text-xs font-semibold flat-btn inline-flex items-center gap-1.5 ${isActive ? 'bg-amber-500 text-black' : 'text-slate-300 hover:text-white hover:bg-slate-800'}`}>
              <FaTshirt className="text-[11px]" />Inventory
            </NavLink>
            <NavLink to="/admin/records" className={({ isActive }) => `px-3 py-1.5 text-xs font-semibold flat-btn inline-flex items-center gap-1.5 ${isActive ? 'bg-amber-500 text-black' : 'text-slate-300 hover:text-white hover:bg-slate-800'}`}>
              <FaNotesMedical className="text-[11px]" />Records
            </NavLink>
            <NavLink to="/admin/insights" className={({ isActive }) => `px-3 py-1.5 text-xs font-semibold flat-btn inline-flex items-center gap-1.5 ${isActive ? 'bg-amber-500 text-black' : 'text-slate-300 hover:text-white hover:bg-slate-800'}`}>
              <FaChartBar className="text-[11px]" />Insights
            </NavLink>
            <NavLink to="/about" className={({ isActive }) => `px-3 py-1.5 text-xs font-semibold flat-btn inline-flex items-center gap-1.5 ${isActive ? 'bg-amber-500 text-black' : 'text-slate-300 hover:text-white hover:bg-slate-800'}`}>
              <FaInfoCircle className="text-[11px]" />About
            </NavLink>
          </nav>

          <div className="shrink-0 flex flex-nowrap items-center space-x-2">
            {/* [SEARCH: Filter by keyword] */}
            {showSearch && (
              <form onSubmit={handleSearch} className="flex flex-nowrap items-center shrink-0">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search bills..."
                  aria-label="Search bills"
                  className="w-24 sm:w-32 md:w-36 px-2 py-1 text-xs rounded bg-slate-800 border border-slate-700 text-white placeholder-slate-400 outline-none"
                />
                {/* [BUTTON: search-header] */}
                <button
                  id="search-header"
                  type="submit"
                  title="Search"
                  className="ml-1 px-2 py-1.5 bg-amber-500 hover:bg-amber-400 text-black text-xs flat-btn cursor-pointer shrink-0"
                >
                  <FaSearch />
                </button>
              </form>
            )}
            <Link to="/profile" title="My profile" className="border border-amber-600/40 hover:bg-slate-800 text-amber-300 text-xs p-1 lg:pr-2.5 rounded-md font-semibold inline-flex items-center gap-1.5">
              <Avatar user={user} size={20} />
              <span className="hidden lg:inline truncate max-w-[160px]">
                {user.username}{user.showLocation && user.country ? ` (${user.country})` : ''}
              </span>
            </Link>
            {/* [BUTTON: logout-header] */}
            <button id="logout-header" onClick={handleLogout} title="Sign Out" className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold flat-btn cursor-pointer inline-flex items-center">
              <FaSignOutAlt />
              <span className="hidden lg:inline ml-1.5">Logout</span>
            </button>
          </div>
        </div>
      </header>
    );
  }

  // _________
  // RENDER: MEMBER NAVBAR (Shown when logged-in user is a Member or Trainer)
  // _________
  if (isLoggedIn) {
    return (
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 h-14 flex flex-nowrap items-center justify-between gap-2 overflow-x-auto">
          <Link to="/calculators" className="shrink-0 flex items-center space-x-2 select-none">
            <div className="w-8 h-8 bg-slate-900 text-white flex items-center justify-center rounded">
              <FaBolt className="text-sm" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-slate-900">FitPulse</span>
              <span className="hidden md:block text-[10px] text-slate-400 -mt-1 font-mono">Member Dashboard</span>
            </div>
          </Link>

          {/* [NAV: Member Links] */}
          <nav className="flex flex-nowrap items-center space-x-1 shrink-0">
            <NavLink to="/calculators" className={({ isActive }) => `px-2 sm:px-3 py-1.5 text-xs sm:text-sm font-medium whitespace-nowrap flat-btn inline-flex items-center gap-1 ${isActive ? 'bg-slate-100 text-slate-900 font-semibold' : 'text-slate-600 hover:bg-slate-100'}`}>
              <FaWeight className="text-xs" />Calculators
            </NavLink>
            <NavLink to="/store" className={({ isActive }) => `px-2 sm:px-3 py-1.5 text-xs sm:text-sm font-medium whitespace-nowrap flat-btn inline-flex items-center gap-1 ${isActive ? 'bg-slate-100 text-slate-900 font-semibold' : 'text-slate-600 hover:bg-slate-100'}`}>
              <FaTshirt className="text-xs" />Store
            </NavLink>
            <NavLink to="/workouts" className={({ isActive }) => `px-2 sm:px-3 py-1.5 text-xs sm:text-sm font-medium whitespace-nowrap flat-btn inline-flex items-center gap-1 ${isActive ? 'bg-slate-100 text-slate-900 font-semibold' : 'text-slate-600 hover:bg-slate-100'}`}>
              <FaDumbbell className="text-xs" />Workouts
            </NavLink>
            <NavLink to="/profile" className={({ isActive }) => `px-2 sm:px-3 py-1.5 text-xs sm:text-sm font-medium whitespace-nowrap flat-btn inline-flex items-center gap-1 ${isActive ? 'bg-slate-100 text-slate-900 font-semibold' : 'text-slate-600 hover:bg-slate-100'}`}>
              <FaUser className="text-xs" />Profile
            </NavLink>
            <NavLink to="/about" className={({ isActive }) => `px-2 sm:px-3 py-1.5 text-xs sm:text-sm font-medium whitespace-nowrap flat-btn inline-flex items-center gap-1 ${isActive ? 'bg-slate-100 text-slate-900 font-semibold' : 'text-slate-600 hover:bg-slate-100'}`}>
              <FaInfoCircle className="text-xs" />About
            </NavLink>
          </nav>

          <div className="shrink-0 flex flex-nowrap items-center space-x-2">
            {/* [SEARCH: Filter by keyword] */}
            {showSearch && (
              <form onSubmit={handleSearch} className="flex flex-nowrap items-center shrink-0">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={pathname === '/workouts' ? 'Search workouts...' : 'Search store...'}
                  aria-label="Search"
                  className="w-24 sm:w-32 md:w-36 px-2 py-1 text-xs flat-input"
                />
                {/* [BUTTON: search-header] */}
                <button
                  id="search-header"
                  type="submit"
                  title="Search"
                  className="ml-1 px-2 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs flat-btn cursor-pointer shrink-0"
                >
                  <FaSearch />
                </button>
              </form>
            )}

            {/* [LINK: Shopping Cart] */}
            <Link to="/cart" className="px-3 py-1.5 flat-box hover:bg-slate-50 text-xs sm:text-sm font-medium flex items-center space-x-2">
              <FaShoppingCart className="text-xs" />
              <span className="hidden sm:inline">Cart</span>
              <span className="bg-slate-900 text-white text-xs px-1.5 rounded font-mono">{cartCount}</span>
            </Link>

            <Link to="/profile" title="My profile" className="bg-slate-100 hover:bg-slate-200 p-1 lg:pr-2 rounded text-slate-800 text-xs font-semibold max-w-[180px] inline-flex items-center gap-1.5">
              <Avatar user={user} size={20} />
              <span className="hidden lg:inline truncate">
                {user.username}{user.showLocation && user.country ? ` (${user.country})` : ''}
              </span>
            </Link>

            {/* [BUTTON: logout-header] */}
            <button id="logout-header" onClick={handleLogout} title="Logout" className="text-xs text-red-600 hover:text-red-800 p-1.5 rounded hover:bg-red-50 cursor-pointer">
              <FaSignOutAlt />
            </button>
          </div>
        </div>
      </header>
    );
  }

  // _________
  // RENDER: GUEST NAVBAR (Shown before login)
  // _________
  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link to="/" className="shrink-0 flex items-center space-x-2 select-none">
          <div className="w-8 h-8 bg-slate-900 text-white flex items-center justify-center rounded">
            <FaBolt className="text-sm" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-slate-900">FitPulse</span>
            <span className="hidden sm:block text-[10px] text-slate-400 -mt-1 font-mono">Health &amp; Fitness Platform</span>
          </div>
        </Link>

        {/* [NAV: Guest Links] */}
        <div className="flex items-center space-x-2">
          <Link to="/about" className="px-3 py-1.5 text-slate-700 hover:bg-slate-100 text-xs font-semibold flat-btn inline-flex items-center gap-1.5">
            <FaInfoCircle />About
          </Link>
          <Link to="/login" className="px-3.5 py-1.5 border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold flat-btn inline-flex items-center gap-1.5">
            <FaSignInAlt />Sign In
          </Link>
          <Link to="/register" className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flat-btn inline-flex items-center gap-1.5">
            <FaUserPlus />Register
          </Link>
        </div>
      </div>
    </header>
  );
};

export default Header;

/*
  =============================================================================
  CONNECTED PAGES & FILES FOR Header.jsx
  =============================================================================
  - client/src/App.jsx               : Rendered globally at the top of all routes.
  - client/src/features/UserSlice.js : Reads logged-in user and dispatches logout().
  - client/src/features/StoreSlice.js: Reads cart item count for the cart badge.
  - client/src/components/Avatar.jsx : Displays the logged-in user's avatar.
  - Navigates to                     : /, /about, /login, /register, /calculators, /workouts, /store, /cart, /profile, /admin, /admin/bills, /admin/users, /admin/tshirts, /admin/workouts, /admin/records, /admin/insights.
*/
