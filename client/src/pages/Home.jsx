// ============================================================
// Route: /
// Home page: public landing page for visitors who are not signed in
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { Link } from 'react-router-dom';
import { FaWeight, FaDumbbell, FaTshirt, FaBolt, FaSignInAlt, FaUserPlus, FaLock } from 'react-icons/fa';

// ------------------------------------------------------------
// 2. Constants: service cards [Icon, icon box classes, label color, title, text]
// Tailwind only creates classes it can see written in full in the code,
// so each color is a complete class name (not built like `bg-${color}-50`).
// ------------------------------------------------------------
const SERVICES = [
  [FaWeight, 'bg-emerald-50 text-emerald-700', 'text-emerald-700', 'Personal Health & Weight Management', 'Calculate BMI, daily calorie targets, and activity steps. Every record is privately stored under your account.'],
  [FaDumbbell, 'bg-blue-50 text-blue-700', 'text-blue-700', 'Targeted Workout Programs', 'Browse structured workout routines for Upper Body, Lower Body, and Cardio with exercise guides.'],
  [FaTshirt, 'bg-purple-50 text-purple-700', 'text-purple-700', 'Training T-Shirt Store & Cart', 'Explore workout apparel, manage your cart, and complete orders with invoice tracking.']
];

// ------------------------------------------------------------
// 3. Home component
// ------------------------------------------------------------
const Home = () => (
  <div className="space-y-10 py-4 max-w-5xl mx-auto">
    {/* ---------------- Welcome box ---------------- */}
    <div className="flat-box p-8 sm:p-12 text-center space-y-6">
      <div className="w-16 h-16 bg-slate-900 text-white rounded-2xl flex items-center justify-center mx-auto text-2xl">
        <FaBolt />
      </div>

      <div className="max-w-2xl mx-auto space-y-3">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">FitPulse Health &amp; Fitness Platform</h1>
        <p className="text-sm text-slate-600">
          Personal health and weight tracking, workout routines, and training apparel. Sign in to access the services.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
        <Link to="/login" className="w-full sm:w-auto px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold flat-btn inline-flex items-center justify-center gap-2">
          <FaSignInAlt className="text-xs" />Sign In to Access Services
        </Link>
        <Link to="/register" className="w-full sm:w-auto px-6 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-semibold flat-btn inline-flex items-center justify-center gap-2">
          <FaUserPlus className="text-xs" />Register New Account
        </Link>
      </div>
    </div>

    {/* ---------------- Service cards ---------------- */}
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {SERVICES.map(([Icon, iconClass, labelClass, title, text]) => (
        <div key={title} className="flat-box p-5 space-y-3">
          <div className={`w-10 h-10 ${iconClass} rounded-lg flex items-center justify-center text-lg`}>
            <Icon />
          </div>
          <h3 className="font-bold text-sm text-slate-900">{title}</h3>
          <p className="text-xs text-slate-600">{text}</p>
          <span className={`text-[11px] font-semibold inline-flex items-center gap-1 ${labelClass}`}>
            <FaLock className="text-[10px]" />Available after sign in
          </span>
        </div>
      ))}
    </div>
  </div>
);

export default Home;
