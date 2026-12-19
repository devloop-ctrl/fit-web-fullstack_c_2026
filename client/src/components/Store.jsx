import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Link, useSearchParams } from 'react-router-dom';
import { getTshirts, addToCart } from '../features/StoreSlice';

// Renders the t-shirt catalog with keyword search and add-to-cart actions
const Store = () => {
  // _________
  // STATE & REDUX (T-shirts list, cart state, and URL ?q= search query)
  // _________
  const dispatch = useDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = (searchParams.get('q') || '').trim().toLowerCase();
  const { tshirts, cart, isLoading, isError, message } = useSelector((state) => state.store);
  const [addedMessage, setAddedMessage] = useState('');
  const [priceSort, setPriceSort] = useState('high');

  // _________
  // EFFECTS (Fetch available t-shirts on mount)
  // _________
  useEffect(() => {
    dispatch(getTshirts());
  }, [dispatch]);

  // _________
  // SEARCH & CART HELPERS (Used in: Store.jsx -> Product Grid & Add to Cart button)
  // _________
  // Search and client-side price sort (Highest Price / Lowest Price)
  const shirts = tshirts
    .filter((shirt) => {
      if (!shirt.isAvailable) return false;
      if (!query) return true;
      return (
        shirt.title.toLowerCase().includes(query) ||
        (shirt.color || '').toLowerCase().includes(query) ||
        (shirt.desc || '').toLowerCase().includes(query)
      );
    })
    .sort((a, b) => (priceSort === 'high' ? Number(b.price) - Number(a.price) : Number(a.price) - Number(b.price)));

  // Returns how many units of a given shirt are currently in the cart
  const inCart = (shirt) => cart.find((item) => item._id === shirt._id)?.qty || 0;

  // _________
  // CART HANDLER (Used in: Store.jsx -> Add to Cart button)
  // _________
  // Adds one unit of the shirt to Redux cart and shows an inline confirmation
  const handleAddToCart = (shirt) => {
    dispatch(addToCart(shirt));
    setAddedMessage(`Added ${shirt.title} to your cart.`);
  };

  // _________
  // RENDER (Store header + Active search bar + T-shirts grid)
  // _________
  return (
    <section className="space-y-6">
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">T-Shirt Store</h2>
          <p className="text-xs text-slate-500">Training t-shirts designed for workouts.</p>
        </div>
        <div className="flex items-center gap-2">
          {/* Client-side price sort dropdown */}
          <select
            id="store-price-sort"
            aria-label="Sort by price"
            value={priceSort}
            onChange={(e) => setPriceSort(e.target.value)}
            className="px-2.5 py-1.5 text-xs flat-input"
          >
            <option value="high">Highest Price</option>
            <option value="low">Lowest Price</option>
          </select>
          {/* [LINK: View Cart] */}
          <Link to="/cart" className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium flat-btn">
            View Cart ({cart.reduce((sum, item) => sum + item.qty, 0)})
          </Link>
        </div>
      </div>

      {/* [SEARCH: Active Filter Banner] */}
      {query && (
        <div className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-200 rounded text-xs text-slate-700">
          <span>Showing results for: <b>{searchParams.get('q')}</b></span>
          {/* [BUTTON: clear-search-store] */}
          <button id="clear-search-store" onClick={() => setSearchParams({})} className="underline text-slate-900 cursor-pointer">
            Clear search
          </button>
        </div>
      )}

      {isError && message && (
        <div className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">{message}</div>
      )}
      {addedMessage && (
        <p className="p-2.5 bg-emerald-50 border border-emerald-200 rounded text-xs text-emerald-800">{addedMessage}</p>
      )}

      {isLoading && tshirts.length === 0 && (
        <p className="text-center text-xs text-slate-400 py-10">Loading t-shirts...</p>
      )}
      {!isLoading && shirts.length === 0 && (
        <p className="text-center text-xs text-slate-400 py-10">No t-shirts available.</p>
      )}

      {/* [SECTION: T-Shirt Product Cards] */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {shirts.map((shirt) => (
          <div key={shirt._id} className="flat-box overflow-hidden flex flex-col justify-between">
            <div className="relative bg-slate-100 h-52 overflow-hidden border-b border-slate-200">
              <img src={shirt.image} alt={shirt.title} className="w-full h-full object-cover" />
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
              {/* [BUTTON: add-cart-store] */}
              {/* Change color: edit Tailwind class */}
              {/* Disable button: edit disabled={} */}
              <button
                id={`add-cart-store-${shirt._id}`}
                data-testid="add-cart-store"
                onClick={() => handleAddToCart(shirt)}
                disabled={inCart(shirt) >= Math.min(10, shirt.stock || 0)}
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

export default Store;

/*
  =============================================================================
  CONNECTED PAGES & FILES FOR Store.jsx (/store)
  =============================================================================
  - client/src/App.jsx                       : Defines the /store route (Member only).
  - client/src/components/Header.jsx         : Navigation link & navbar ?q= search bar.
  - client/src/components/Cart.jsx           : Linked via "View Cart" (/cart) and shares cart state.
  - client/src/features/StoreSlice.js        : Dispatches getTshirts() & addToCart(), reads state.store.
  - client/src/components/admin/Tshirts.jsx  : Admin page that manages the same tshirts collection.
  - server/index.js                          : API route GET /api/tshirts.
  - server/models/Tshirts.js                 : MongoDB schema for tshirts.
*/
