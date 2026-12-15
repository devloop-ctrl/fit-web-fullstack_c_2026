// ============================================================
// Route: /admin
// Admin page: overview with a card and a count for each section,
// and the shop location that deliveries start from
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { FaFileInvoiceDollar, FaUsers, FaDumbbell, FaTshirt, FaNotesMedical, FaMapMarkerAlt } from 'react-icons/fa';
import { getBills } from '../../features/BillSlice';
import { getUsers } from '../../features/UserSlice';
import { getWorkouts } from '../../features/WorkoutSlice';
import { getTshirts } from '../../features/TshirtSlice';
import { getRecords } from '../../features/RecordSlice';
import { getShop, setShopLocation } from '../../features/ShopSlice';
import { addToast } from '../../features/ToastSlice';
import ErrorBox from '../../components/ErrorBox';
import MapEmbed from '../../components/MapEmbed';
import { getCurrentLocation } from '../../utils/location';
import { showDate } from '../../utils/format';

// ------------------------------------------------------------
// 2. Constants: sections [count key, url, title, description, Icon]
// ------------------------------------------------------------
const SECTIONS = [
  ['bills', '/admin/bills', 'Billing & Invoices', 'View invoices, mark them paid or pending, and delete them', FaFileInvoiceDollar],
  ['users', '/admin/users', 'Users', 'Create, edit and delete member, trainer and admin accounts', FaUsers],
  ['workouts', '/admin/workouts', 'Workouts', 'Manage workout routines and exercise plans', FaDumbbell],
  ['tshirts', '/admin/tshirts', 'T-Shirts Inventory', 'Manage store apparel, pricing, and stock', FaTshirt],
  ['records', '/admin/records', 'Measurement Records', 'Create, edit and delete member body measurement logs', FaNotesMedical]
];

// ------------------------------------------------------------
// 3. AdminDashboard component
// ------------------------------------------------------------
const AdminDashboard = () => {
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

  const { shop, isLoading: shopLoading, isError: shopError, message: shopMessage } = useSelector((state) => state.shop);

  // --- Page state ---
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState('');

  // --- Effects ---
  // READ: load every collection so the counts are up to date, and the shop location
  useEffect(() => {
    dispatch(getBills());
    dispatch(getUsers());
    dispatch(getWorkouts());
    dispatch(getTshirts());
    dispatch(getRecords());
    dispatch(getShop());
  }, [dispatch]);

  // --- Functions ---

  // "Set shop location": read this device's real location, then save it as the shop
  const handleSetShop = async () => {
    setLocationError('');
    setIsLocating(true);
    try {
      const { location, accuracy } = await getCurrentLocation();
      const result = await dispatch(setShopLocation({ ...location, accuracy }));
      if (setShopLocation.fulfilled.match(result)) {
        dispatch(addToast('Shop location saved'));
      }
    } catch (err) {
      setLocationError(err.message); // the browser could not give a location
    } finally {
      setIsLocating(false);
    }
  };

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

      {/* ---------------- Shop location (deliveries start here) ---------------- */}
      <div className="flat-box p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-slate-100 text-slate-800 rounded-lg flex items-center justify-center text-base">
              <FaMapMarkerAlt />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900">Shop Location</h3>
              <p className="text-xs text-slate-500">Delivery distances and fees are measured from here.</p>
            </div>
          </div>

          <p className="text-xs text-slate-700">
            {shop ? `Set on ${showDate(shop.updatedAt)} (±${shop.accuracy} m)` : 'Not set yet: delivery is off'}
          </p>

          {(locationError || shopError) && <ErrorBox message={locationError || shopMessage} />}

          <button
            onClick={handleSetShop}
            disabled={isLocating || shopLoading}
            className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs flat-btn cursor-pointer disabled:bg-slate-400 disabled:cursor-not-allowed"
          >
            {isLocating ? 'Finding your location...' : 'Set shop location to where I am now'}
          </button>
        </div>

        {shop && <MapEmbed location={shop.location} height={200} title="Shop location" />}
      </div>
    </section>
  );
};

export default AdminDashboard;
