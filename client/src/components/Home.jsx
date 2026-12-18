import { Link } from 'react-router-dom';
import { FaWeight, FaDumbbell, FaTshirt, FaBolt, FaSignInAlt, FaUserPlus, FaLock, FaInfoCircle } from 'react-icons/fa';

// _________
// HOME PAGE (Public landing page with welcome hero and service cards)
// _________
const Home = () => (
  <div className="space-y-10 py-4 max-w-5xl mx-auto">
    {/* [SECTION: Welcome Hero & Auth Links] */}
    <div className="flat-box p-8 sm:p-12 text-center space-y-6">
      <div className="w-16 h-16 bg-slate-900 text-white rounded-2xl flex items-center justify-center mx-auto text-2xl">
        <FaBolt />
      </div>

      <div className="max-w-2xl mx-auto space-y-3">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          FitPulse Health &amp; Fitness Platform
        </h1>
        <p className="text-sm text-slate-600">
          Personal health and weight tracking, workout routines, and training apparel. Sign in to access the services.
        </p>
      </div>

      {/* [LINKS: Sign In, Register, About] */}
      {/* Change color: edit Tailwind class */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
        <Link to="/login" className="w-full sm:w-auto px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold flat-btn inline-flex items-center justify-center gap-2">
          <FaSignInAlt className="text-xs" />Sign In to Access Services
        </Link>
        <Link to="/register" className="w-full sm:w-auto px-6 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-semibold flat-btn inline-flex items-center justify-center gap-2">
          <FaUserPlus className="text-xs" />Register New Account
        </Link>
        <Link to="/about" className="w-full sm:w-auto px-6 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-semibold flat-btn inline-flex items-center justify-center gap-2">
          <FaInfoCircle className="text-xs" />About Project
        </Link>
      </div>
    </div>

    {/* [SECTION: Platform Service Cards] */}
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="flat-box p-5 space-y-3">
        <div className="w-10 h-10 bg-emerald-50 text-emerald-700 rounded-lg flex items-center justify-center text-lg">
          <FaWeight />
        </div>
        <h3 className="font-bold text-sm text-slate-900">Personal Health &amp; Weight Management</h3>
        <p className="text-xs text-slate-600">
          Calculate BMI, daily calorie targets, and activity steps. Every record is privately stored under your account.
        </p>
        <span className="text-[11px] font-semibold inline-flex items-center gap-1 text-emerald-700">
          <FaLock className="text-[10px]" />Available after sign in
        </span>
      </div>

      <div className="flat-box p-5 space-y-3">
        <div className="w-10 h-10 bg-blue-50 text-blue-700 rounded-lg flex items-center justify-center text-lg">
          <FaDumbbell />
        </div>
        <h3 className="font-bold text-sm text-slate-900">Targeted Workout Programs</h3>
        <p className="text-xs text-slate-600">
          Browse structured workout routines for Upper Body, Lower Body, and Cardio with exercise guides.
        </p>
        <span className="text-[11px] font-semibold inline-flex items-center gap-1 text-blue-700">
          <FaLock className="text-[10px]" />Available after sign in
        </span>
      </div>

      <div className="flat-box p-5 space-y-3">
        <div className="w-10 h-10 bg-purple-50 text-purple-700 rounded-lg flex items-center justify-center text-lg">
          <FaTshirt />
        </div>
        <h3 className="font-bold text-sm text-slate-900">Training T-Shirt Store &amp; Cart</h3>
        <p className="text-xs text-slate-600">
          Explore workout apparel, manage your cart, and complete orders with invoice tracking.
        </p>
        <span className="text-[11px] font-semibold inline-flex items-center gap-1 text-purple-700">
          <FaLock className="text-[10px]" />Available after sign in
        </span>
      </div>
    </div>
  </div>
);

export default Home;

/*
  =============================================================================
  CONNECTED PAGES & FILES FOR Home.jsx (/)
  =============================================================================
  - client/src/App.jsx                   : Defines the public / route (redirects logged-in users).
  - client/src/components/Login.jsx      : Linked via "Sign In" button (/login).
  - client/src/components/Registration.jsx : Linked via "Register" button (/register).
  - client/src/components/About.jsx      : Linked via "About" button (/about).
*/
