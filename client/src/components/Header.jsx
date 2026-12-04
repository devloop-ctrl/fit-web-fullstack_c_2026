// ============================================================
// Header: the top bar. It changes depending on who is signed in
//   Admin  -> admin links
//   Member -> member links + cart button
//   Guest  -> sign in / register buttons
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useSelector, useDispatch } from 'react-redux';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  FaFileInvoiceDollar, FaUsers, FaDumbbell, FaTshirt, FaNotesMedical, FaWeight, FaUser,
  FaBolt, FaShieldAlt, FaSignOutAlt, FaSignInAlt, FaShoppingCart, FaUserPlus
} from 'react-icons/fa';
import { addToast } from '../features/ToastSlice';
import { toggleCartDrawer } from '../features/CartSlice';
import { logout } from '../features/UserSlice';
import Avatar from './Avatar';

// ------------------------------------------------------------
// 2. Constants: navigation links [url, label, Icon]
// ------------------------------------------------------------
const ADMIN_LINKS = [
  ['/admin/bills', 'Invoices', FaFileInvoiceDollar],
  ['/admin/users', 'Users', FaUsers],
  ['/admin/workouts', 'Workouts', FaDumbbell],
  ['/admin/tshirts', 'Inventory', FaTshirt],
  ['/admin/records', 'Records', FaNotesMedical]
];

const MEMBER_LINKS = [
  ['/calculators', 'Calculators', FaWeight],
  ['/store', 'T-Shirts', FaTshirt],
  ['/workouts', 'Workouts', FaDumbbell],
  ['/profile', 'Profile', FaUser]
];

// ------------------------------------------------------------
// 3. Small part: the logo (used by member and guest headers)
// ------------------------------------------------------------
const Logo = ({ subtitle, to }) => (
  <Link to={to} className="flex items-center space-x-2 select-none">
    <div className="w-8 h-8 bg-slate-900 text-white flex items-center justify-center rounded">
      <FaBolt className="text-sm" />
    </div>
    <div>
      <span className="text-lg font-bold tracking-tight text-slate-900">FitPulse</span>
      <span className="hidden sm:block text-[10px] text-slate-400 -mt-1 font-mono">{subtitle}</span>
    </div>
  </Link>
);

// ------------------------------------------------------------
// 4. Header component
// ------------------------------------------------------------
const Header = () => {
  // --- Data from Redux ---
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((state) => state.user.user);
  const cartCount = useSelector((state) => state.cart.items.reduce((sum, item) => sum + item.qty, 0));

  // --- Functions ---

  // Sign out and go back to the home page
  const handleLogout = () => {
    dispatch(logout());
    dispatch(addToast('You have signed out.'));
    navigate('/');
  };

  // --- Render: ADMIN header ---
  if (user?.role === 'Admin') {
    return (
      <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-30 shadow-md">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          {/* ---------------- Logo ---------------- */}
          <Link to="/admin" className="flex items-center space-x-2.5 select-none">
            <div className="w-8 h-8 bg-amber-500 text-black flex items-center justify-center rounded">
              <FaShieldAlt className="text-sm" />
            </div>
            <div className="text-base font-extrabold tracking-tight text-white">
              FitPulse <span className="text-amber-400 font-semibold text-xs uppercase ml-1">Admin</span>
            </div>
          </Link>

          {/* ---------------- Admin links ---------------- */}
          <nav className="flex items-center space-x-1 overflow-x-auto">
            {ADMIN_LINKS.map(([to, label, Icon]) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `px-3 py-1.5 text-xs font-semibold flat-btn inline-flex items-center gap-1.5 ${
                    isActive ? 'bg-amber-500 text-black' : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }`
                }
              >
                <Icon className="text-[11px]" />{label}
              </NavLink>
            ))}
          </nav>

          {/* ---------------- Avatar + name (links to the profile) + sign out ---------------- */}
          <div className="flex items-center space-x-2">
            <Link
              to="/profile"
              title="My profile"
              className="border border-amber-600/40 hover:bg-slate-800 text-amber-300 text-xs pl-1 pr-2.5 py-1 rounded-md font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <Avatar user={user} size={20} />
              <span className="truncate max-w-[120px]">{user.name || user.username}</span>
            </Link>
            <button onClick={handleLogout} className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold flat-btn cursor-pointer inline-flex items-center">
              <FaSignOutAlt />
              <span className="hidden sm:inline ml-1.5">Sign Out</span>
            </button>
          </div>
        </div>
      </header>
    );
  }

  // --- Render: MEMBER header ---
  if (user) {
    return (
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          {/* ---------------- Logo ---------------- */}
          <Logo subtitle="Member Dashboard" to="/calculators" />

          {/* ---------------- Member links ---------------- */}
          <nav className="flex items-center space-x-1">
            {MEMBER_LINKS.map(([to, label, Icon]) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `px-3 py-1.5 text-xs sm:text-sm font-medium flat-btn inline-flex items-center gap-1 ${
                    isActive ? 'bg-slate-100 text-slate-900 font-semibold' : 'text-slate-600 hover:bg-slate-100'
                  }`
                }
              >
                <Icon className="text-xs" />{label}
              </NavLink>
            ))}
          </nav>

          {/* ---------------- Cart + user name + sign out ---------------- */}
          <div className="flex items-center space-x-2">
            <button onClick={() => dispatch(toggleCartDrawer(true))} className="px-3 py-1.5 flat-box hover:bg-slate-50 text-xs sm:text-sm font-medium flex items-center space-x-2 cursor-pointer">
              <FaShoppingCart className="text-xs" />
              <span className="hidden sm:inline">Cart</span>
              <span className="bg-slate-900 text-white text-xs px-1.5 rounded font-mono">{cartCount}</span>
            </button>
            <Link to="/profile" title="My profile" className="bg-slate-100 hover:bg-slate-200 pl-1 pr-2 py-1 rounded text-slate-800 text-xs font-semibold max-w-[140px] inline-flex items-center gap-1.5 transition-colors">
              <Avatar user={user} size={20} />
              <span className="truncate">{user.name || user.username}</span>
            </Link>
            <button onClick={handleLogout} title="Sign Out" className="text-xs text-red-600 hover:text-red-800 p-1.5 rounded hover:bg-red-50 cursor-pointer">
              <FaSignOutAlt />
            </button>
          </div>
        </div>
      </header>
    );
  }

  // --- Render: GUEST header ---
  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        {/* ---------------- Logo ---------------- */}
        <Logo subtitle="Health & Fitness Platform" to="/" />

        {/* ---------------- Sign in / Register ---------------- */}
        <div className="flex items-center space-x-2">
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
