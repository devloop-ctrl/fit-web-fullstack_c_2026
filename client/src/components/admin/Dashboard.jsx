import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { FaFileInvoiceDollar, FaUsers, FaDumbbell, FaTshirt, FaNotesMedical, FaMapMarkerAlt } from 'react-icons/fa';
import { getUsers } from '../../features/UserSlice';
import { getWorkouts, getRecords } from '../../features/FitnessSlice';
import { getBills, getTshirts, getShop, setShopLocation } from '../../features/StoreSlice';
import MapEmbed from '../MapEmbed';
import { getCurrentLocation } from '../../utils/location';

// Renders the admin overview dashboard with section counts and shop location
const AdminDashboard = () => {
  // _________
  // STATE & REDUX (Collection counts and shop location state)
  // _________
  const dispatch = useDispatch();
  const usersCount = useSelector((state) => state.user.users.length);
  const workoutsCount = useSelector((state) => state.fitness.workouts.length);
  const recordsCount = useSelector((state) => state.fitness.records.length);
  const billsCount = useSelector((state) => state.store.bills.length);
  const tshirtsCount = useSelector((state) => state.store.tshirts.length);
  const { shop, isSaving, isError, message } = useSelector((state) => state.store);

  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [shopStatus, setShopStatus] = useState('');

  // _________
  // EFFECTS (Load counts for all admin sections and current shop location)
  // _________
  useEffect(() => {
    dispatch(getBills());
    dispatch(getUsers());
    dispatch(getWorkouts());
    dispatch(getTshirts());
    dispatch(getRecords());
    dispatch(getShop());
  }, [dispatch]);

  // _________
  // HANDLERS (Read admin device GPS and save as shop location)
  // _________
  // Reads the admin's GPS coordinates and saves them as the shop location
  const handleSetShop = async () => {
    setLocationError('');
    setShopStatus('');
    setIsLocating(true);
    try {
      const { location, accuracy } = await getCurrentLocation();
      const result = await dispatch(setShopLocation({ ...location, accuracy }));
      if (setShopLocation.fulfilled.match(result)) {
        setShopStatus('Shop location saved.');
      }
    } catch (err) {
      setLocationError(err.message);
    } finally {
      setIsLocating(false);
    }
  };

  // _________
  // RENDER (Summary banner + Admin navigation cards + Shop location box)
  // _________
  return (
    <section className="space-y-6">
      {/* [SECTION: Summary Banner] */}
      <div className="flat-box p-4 bg-slate-900 text-white flex flex-col sm:flex-row justify-between sm:items-center gap-3">
        <div>
          <h2 className="text-base font-bold">Admin Management Dashboard</h2>
          <p className="text-xs text-slate-400">Select a section below to view or manage records.</p>
        </div>

        <div className="flex flex-wrap gap-4 text-xs font-mono">
          <span>Bills: <b>{billsCount}</b></span>
          <span>Users: <b>{usersCount}</b></span>
          <span>Workouts: <b>{workoutsCount}</b></span>
          <span>T-Shirts: <b>{tshirtsCount}</b></span>
          <span>Records: <b>{recordsCount}</b></span>
        </div>
      </div>

      {/* [SECTION: Admin Section Cards] */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Link to="/admin/bills" className="flat-box p-5 hover:border-slate-400 flex flex-col justify-between space-y-4">
          <div className="flex items-start justify-between">
            <div className="w-10 h-10 bg-slate-100 text-slate-800 rounded-lg flex items-center justify-center text-base">
              <FaFileInvoiceDollar />
            </div>
            <span className="text-xl font-bold font-mono text-slate-900">{billsCount}</span>
          </div>
          <div>
            <h3 className="font-bold text-sm text-slate-900">Billing &amp; Invoices</h3>
            <p className="text-xs text-slate-500 mt-1">View customer invoices (read-only).</p>
          </div>
        </Link>

        <Link to="/admin/users" className="flat-box p-5 hover:border-slate-400 flex flex-col justify-between space-y-4">
          <div className="flex items-start justify-between">
            <div className="w-10 h-10 bg-slate-100 text-slate-800 rounded-lg flex items-center justify-center text-base">
              <FaUsers />
            </div>
            <span className="text-xl font-bold font-mono text-slate-900">{usersCount}</span>
          </div>
          <div>
            <h3 className="font-bold text-sm text-slate-900">Users</h3>
            <p className="text-xs text-slate-500 mt-1">View registered member, trainer, and admin accounts (read-only).</p>
          </div>
        </Link>

        <Link to="/admin/workouts" className="flat-box p-5 hover:border-slate-400 flex flex-col justify-between space-y-4">
          <div className="flex items-start justify-between">
            <div className="w-10 h-10 bg-slate-100 text-slate-800 rounded-lg flex items-center justify-center text-base">
              <FaDumbbell />
            </div>
            <span className="text-xl font-bold font-mono text-slate-900">{workoutsCount}</span>
          </div>
          <div>
            <h3 className="font-bold text-sm text-slate-900">Workouts</h3>
            <p className="text-xs text-slate-500 mt-1">Manage workout routines and exercise plans.</p>
          </div>
        </Link>

        <Link to="/admin/tshirts" className="flat-box p-5 hover:border-slate-400 flex flex-col justify-between space-y-4">
          <div className="flex items-start justify-between">
            <div className="w-10 h-10 bg-slate-100 text-slate-800 rounded-lg flex items-center justify-center text-base">
              <FaTshirt />
            </div>
            <span className="text-xl font-bold font-mono text-slate-900">{tshirtsCount}</span>
          </div>
          <div>
            <h3 className="font-bold text-sm text-slate-900">T-Shirts Inventory</h3>
            <p className="text-xs text-slate-500 mt-1">Manage store apparel, pricing, and stock.</p>
          </div>
        </Link>

        <Link to="/admin/records" className="flat-box p-5 hover:border-slate-400 flex flex-col justify-between space-y-4">
          <div className="flex items-start justify-between">
            <div className="w-10 h-10 bg-slate-100 text-slate-800 rounded-lg flex items-center justify-center text-base">
              <FaNotesMedical />
            </div>
            <span className="text-xl font-bold font-mono text-slate-900">{recordsCount}</span>
          </div>
          <div>
            <h3 className="font-bold text-sm text-slate-900">Measurement Records</h3>
            <p className="text-xs text-slate-500 mt-1">Add and view member body measurement logs.</p>
          </div>
        </Link>
      </div>

      {/* [SECTION: Shop Location] */}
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
            {shop ? `Set on ${new Date(shop.updatedAt).toLocaleDateString()} (±${shop.accuracy} m)` : 'Not set yet'}
          </p>

          {(locationError || isError) && (
            <p className="p-2 bg-red-50 border border-red-200 rounded text-xs text-red-700">
              {locationError || message}
            </p>
          )}
          {shopStatus && (
            <p className="p-2 bg-emerald-50 border border-emerald-200 rounded text-xs text-emerald-800">
              {shopStatus}
            </p>
          )}

          {/* [BUTTON: Set Shop Location] */}
          {/* Change color: edit Tailwind class */}
          {/* Disable button: edit disabled={} */}
          <button
            onClick={handleSetShop}
            disabled={isLocating || isSaving}
            className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs flat-btn cursor-pointer disabled:bg-slate-400"
          >
            {isLocating ? 'Finding your location...' : 'Set shop location to where I am now'}
          </button>
        </div>

        {shop?.location && <MapEmbed location={shop.location} height={200} title="Shop location" />}
      </div>
    </section>
  );
};

export default AdminDashboard;
