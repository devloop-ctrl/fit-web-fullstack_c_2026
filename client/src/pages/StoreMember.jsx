// ============================================================
// Route: /store
// Member page: t-shirt catalog loaded from the database
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getTshirts } from '../features/TshirtSlice';
import { addToCart, toggleCartDrawer, maxQty } from '../features/CartSlice';
import { addToast } from '../features/ToastSlice';
import ErrorBox from '../components/ErrorBox';

// ------------------------------------------------------------
// 2. Constants
// ------------------------------------------------------------
const NEW_FOR_DAYS = 30;
const ONE_DAY = 24 * 60 * 60 * 1000;

// ------------------------------------------------------------
// 3. StoreMember component
// ------------------------------------------------------------
const StoreMember = () => {
  // --- Data from Redux ---
  const dispatch = useDispatch();
  const { tshirts, isLoading, isError, message } = useSelector((state) => state.tshirt);
  const cartItems = useSelector((state) => state.cart.items);

  // The time when the page opened (used for the "New" badge)
  const [now] = useState(Date.now);

  // --- Effects ---
  // READ: load the t-shirts when the page opens
  useEffect(() => {
    dispatch(getTshirts());
  }, [dispatch]);

  // --- Calculated values ---
  // Only shirts the admin made available are shown
  const shirts = tshirts.filter((shirt) => shirt.isAvailable);

  const inCart = (shirt) => cartItems.find((item) => item._id === shirt._id)?.qty || 0;
  const isNew = (shirt) => now - new Date(shirt.releaseDate).getTime() < NEW_FOR_DAYS * ONE_DAY;

  // --- Functions ---

  // Add a shirt to the cart and show a message
  const handleAddToCart = (shirt) => {
    dispatch(addToCart(shirt));
    dispatch(addToast(`Added ${shirt.title}`));
  };

  // --- Render ---
  return (
    <section className="space-y-6">
      {/* ---------------- Page title ---------------- */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">T-Shirt Store</h2>
          <p className="text-xs text-slate-500">Training t-shirts designed for workouts.</p>
        </div>
        <button onClick={() => dispatch(toggleCartDrawer(true))} className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium flat-btn cursor-pointer">
          View Cart
        </button>
      </div>

      {/* ---------------- Error / loading / empty messages ---------------- */}
      {isError && <ErrorBox message={message} />}
      {isLoading && tshirts.length === 0 && <p className="text-center text-xs text-slate-400 py-10">Loading t-shirts...</p>}
      {!isLoading && shirts.length === 0 && <p className="text-center text-xs text-slate-400 py-10">No t-shirts available.</p>}

      {/* ---------------- Shirts grid ---------------- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {shirts.map((shirt) => (
          <div key={shirt._id} className="flat-box overflow-hidden flex flex-col justify-between">
            <div className="relative bg-slate-100 h-52 overflow-hidden border-b border-slate-200">
              <img src={shirt.image} alt={shirt.title} className="w-full h-full object-cover" />
              {isNew(shirt) && (
                <span className="absolute top-2 left-2 px-2 py-0.5 bg-emerald-600 text-white text-[10px] font-bold rounded">NEW</span>
              )}
            </div>

            <div className="p-3 space-y-1">
              <div className="text-[11px] text-slate-400 uppercase font-mono">{shirt.color}</div>
              <div className="font-bold text-xs text-slate-900">{shirt.title}</div>
              <div className="text-xs text-slate-500">{shirt.desc}</div>
              <div className={`text-[11px] font-semibold ${shirt.stock > 0 ? 'text-slate-500' : 'text-red-600'}`}>
                {shirt.stock > 0 ? `${shirt.stock} left` : 'Sold out'}
              </div>
            </div>

            <div className="p-3 border-t border-slate-100 flex items-center justify-between">
              <span className="font-bold text-sm text-slate-900">${Number(shirt.price).toFixed(2)}</span>
              <button
                onClick={() => handleAddToCart(shirt)}
                disabled={inCart(shirt) >= maxQty(shirt.stock)}
                className="px-3 py-1 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium flat-btn cursor-pointer disabled:bg-slate-400 disabled:cursor-not-allowed"
              >
                Add to Cart
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default StoreMember;
