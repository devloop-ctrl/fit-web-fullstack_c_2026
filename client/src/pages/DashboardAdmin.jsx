// ============================================================
// Route: /admin
// Admin page: overview with a card and a count for each section
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { FaFileInvoiceDollar, FaUsers, FaDumbbell, FaTshirt, FaNotesMedical } from 'react-icons/fa';
import { getBills } from '../features/BillSlice';
import { getUsers } from '../features/UserSlice';
import { getWorkouts } from '../features/WorkoutSlice';
import { getTshirts } from '../features/TshirtSlice';
import { getRecords } from '../features/RecordSlice';

// ------------------------------------------------------------
// 2. Constants: sections [count key, url, title, description, Icon]
// ------------------------------------------------------------
const SECTIONS = [
  ['bills', '/admin/bills', 'Billing & Invoices', 'Read-only audit log of customer checkout invoices', FaFileInvoiceDollar],
  ['users', '/admin/users', 'Users', 'Create and view member and trainer accounts', FaUsers],
  ['workouts', '/admin/workouts', 'Workouts', 'Manage workout routines and exercise plans', FaDumbbell],
  ['tshirts', '/admin/tshirts', 'T-Shirts Inventory', 'Manage store apparel, pricing, and stock', FaTshirt],
  ['records', '/admin/records', 'Measurement Records', 'Create and view member body measurement logs', FaNotesMedical]
];

// ------------------------------------------------------------
// 3. DashboardAdmin component
// ------------------------------------------------------------
const DashboardAdmin = () => {
  // --- Data from Redux ---
  const dispatch = useDispatch();

  // How many items each section has
  const counts = {
    bills: useSelector((state) => state.bill.bills.length),
    users: useSelector((state) => state.user.users.length),
    workouts: useSelector((state) => state.workout.workouts.length),
    tshirts: useSelector((state) => state.tshirt.tshirts.length),
    records: useSelector((state) => state.record.records.length)
  };

  // --- Effects ---
  // READ: load every collection so the counts are up to date
  useEffect(() => {
    dispatch(getBills());
    dispatch(getUsers());
    dispatch(getWorkouts());
    dispatch(getTshirts());
    dispatch(getRecords());
  }, [dispatch]);

  // --- Render ---
  return (
    <section className="space-y-6">
      {/* ---------------- Top banner with counts ---------------- */}
      <div className="flat-box p-4 bg-slate-900 text-white flex flex-col sm:flex-row justify-between sm:items-center gap-3">
        <div>
          <h2 className="text-base font-bold">Admin Management Dashboard</h2>
          <p className="text-xs text-slate-400">Select a section below to manage database records.</p>
        </div>

        <div className="flex flex-wrap gap-4 text-xs font-mono">
          {SECTIONS.map(([key, , title]) => (
            <span key={key}>{title}: <b>{counts[key]}</b></span>
          ))}
        </div>
      </div>

      {/* ---------------- Section cards ---------------- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {SECTIONS.map(([key, url, title, description, Icon]) => (
          <Link key={key} to={url} className="flat-box p-5 hover:border-slate-400 transition-colors flex flex-col justify-between space-y-4">
            <div className="flex items-start justify-between">
              <div className="w-10 h-10 bg-slate-100 text-slate-800 rounded-lg flex items-center justify-center text-base">
                <Icon />
              </div>
              <span className="text-xl font-bold font-mono text-slate-900">{counts[key]}</span>
            </div>

            <div>
              <h3 className="font-bold text-sm text-slate-900">{title}</h3>
              <p className="text-xs text-slate-500 mt-1">{description}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
};

export default DashboardAdmin;
