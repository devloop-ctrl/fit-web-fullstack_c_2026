// ============================================================
// CartDrawer: the sliding shopping cart (members only)
// Pickup is free. Delivery follows the member's live location on a Google Map;
// the server works out the distance and the fee.
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { FaTimes } from 'react-icons/fa';
import { toggleCartDrawer, updateCartQty, checkout, getDeliveryQuote, maxQty } from '../features/CartSlice';
import { getTshirts } from '../features/TshirtSlice';
import { addToast } from '../features/ToastSlice';
import ErrorBox from './ErrorBox';
import MapEmbed from './MapEmbed';
import useLiveLocation from '../utils/useLiveLocation';
import { roundCoord, directionsUrl } from '../utils/location';

// ------------------------------------------------------------
// 2. Constants: the delivery choices [value, label]
// ------------------------------------------------------------
const DELIVERY_OPTIONS = [
  ['pickup', 'Pick up at the shop (free)'],
  ['delivery', 'Deliver to my location']
];

// ------------------------------------------------------------
// 3. CartDrawer component
// ------------------------------------------------------------
const CartDrawer = () => {
  // --- Data from Redux ---
  const dispatch = useDispatch();
  const { items, isDrawerOpen, isLoading } = useSelector((state) => state.cart);
  const user = useSelector((state) => state.user.user);

  // --- Delivery state ---
  const [deliveryMethod, setDeliveryMethod] = useState('pickup');
  const [quote, setQuote] = useState(null); // { distanceKm, deliveryFee, shop } from the server
  const [quoteError, setQuoteError] = useState('');
  const isDelivery = deliveryMethod === 'delivery';

  // Follow the member's real location only while the cart is open and delivery is chosen
  const { location, accuracy, error: locationError } = useLiveLocation(isDrawerOpen && isDelivery);

  // Rounded to about 11 m, so a new quote is asked for only when the member has really moved
  const lat = location ? roundCoord(location.lat) : null;
  const lng = location ? roundCoord(location.lng) : null;
  const hasQuote = isDelivery && location !== null && quote !== null;

  // --- Totals (shown here as a preview; the server calculates the real bill) ---
  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const tax = subtotal * 0.05;
  const deliveryFee = hasQuote ? quote.deliveryFee : 0;
  const total = subtotal + tax + deliveryFee;

  // --- Effects ---
  // Ask the server for the distance and fee each time the location changes
  useEffect(() => {
    if (lat === null) return undefined;

    let isLatest = true; // ignore this answer if the member has moved again meanwhile
    dispatch(getDeliveryQuote({ lat, lng })).then((result) => {
      if (!isLatest) return;
      if (getDeliveryQuote.fulfilled.match(result)) {
        setQuote(result.payload);
        setQuoteError('');
      } else {
        setQuote(null);
        setQuoteError(result.payload);
      }
    });

    return () => {
      isLatest = false;
    };
  }, [dispatch, lat, lng]);

  // --- Functions ---

  // Pay: send only the shirt ids and quantities (+ the location for delivery); the server does the rest
  const handleCheckout = async () => {
    const order = {
      userId: user._id,
      items: items.map((item) => ({ tshirtId: item._id, qty: item.qty })),
      deliveryMethod,
      location: isDelivery ? { lat, lng } : undefined
    };

    const result = await dispatch(checkout(order));
    if (checkout.fulfilled.match(result)) {
      dispatch(addToast(`Bill created: $${result.payload.total.toFixed(2)}`));
      dispatch(getTshirts()); // the stock has changed
      setDeliveryMethod('pickup'); // stop following the location
    } else {
      dispatch(addToast(`Checkout error: ${result.payload}`));
    }
  };

  // --- Render ---
  return (
    <>
      {/* ---------------- Dark background (click to close) ---------------- */}
      {isDrawerOpen && (
        <div onClick={() => dispatch(toggleCartDrawer(false))} className="fixed inset-0 bg-black/40 z-40" />
      )}

      {/* ---------------- Drawer ---------------- */}
      <div
        className={`fixed top-0 right-0 h-full w-full max-w-sm bg-white border-l border-slate-200 z-50 transition-transform duration-200 flex flex-col ${
          isDrawerOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* ---------------- Title ---------------- */}
        <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
          <span className="font-bold text-sm text-slate-900">Shopping Cart</span>
          <button onClick={() => dispatch(toggleCartDrawer(false))} className="text-slate-500 hover:text-black cursor-pointer">
            <FaTimes />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {/* ---------------- Cart items ---------------- */}
          {items.length === 0 && <div className="text-center text-xs text-slate-400 py-10">Cart is empty.</div>}

          {items.map((item) => (
            <div key={item._id} className="p-2 border border-slate-200 rounded flex justify-between items-center text-xs">
              <div className="flex-1 pr-2">
                <div className="font-bold text-slate-900">{item.title}</div>
                <div className="text-slate-500 font-mono">${(item.price * item.qty).toFixed(2)}</div>
              </div>

              <div className="flex items-center space-x-1.5">
                <button onClick={() => dispatch(updateCartQty({ _id: item._id, delta: -1 }))} className="w-5 h-5 border border-slate-200 hover:bg-slate-100 cursor-pointer">-</button>
                <span className="w-4 text-center font-mono">{item.qty}</span>
                <button
                  onClick={() => dispatch(updateCartQty({ _id: item._id, delta: 1 }))}
                  disabled={item.qty >= maxQty(item.stock)}
                  className="w-5 h-5 border border-slate-200 hover:bg-slate-100 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  +
                </button>
              </div>
            </div>
          ))}

          {/* ---------------- Pickup or delivery ---------------- */}
          {items.length > 0 && (
            <div className="pt-3 border-t border-slate-200 space-y-2 text-xs">
              <div className="font-bold text-slate-900">Delivery</div>

              {DELIVERY_OPTIONS.map(([value, label]) => (
                <label key={value} className="flex items-center gap-2 cursor-pointer text-slate-700">
                  <input
                    type="radio"
                    name="deliveryMethod"
                    value={value}
                    checked={deliveryMethod === value}
                    onChange={() => setDeliveryMethod(value)}
                  />
                  {label}
                </label>
              ))}

              {isDelivery && (
                <div className="space-y-2">
                  {locationError && <ErrorBox message={locationError} />}
                  {!location && !locationError && <p className="text-slate-400">Finding your location...</p>}

                  {location && (
                    <>
                      <MapEmbed location={location} title="Your delivery location" />
                      <p className="text-slate-500">Your live location (±{accuracy} m)</p>
                      {quoteError && <ErrorBox message={quoteError} />}
                    </>
                  )}

                  {hasQuote && (
                    <div className="space-y-1">
                      <p className="font-semibold text-slate-900">
                        {quote.distanceKm} km from the shop · Delivery ${quote.deliveryFee.toFixed(2)}
                      </p>
                      <a
                        href={directionsUrl(quote.shop, location)}
                        target="_blank"
                        rel="noreferrer"
                        className="text-slate-600 underline hover:text-black"
                      >
                        Directions from the shop
                      </a>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* ---------------- Totals + pay button ---------------- */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 space-y-2 text-xs">
          <div className="flex justify-between text-slate-600">
            <span>Subtotal</span>
            <span>${subtotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>Tax (5%)</span>
            <span>${tax.toFixed(2)}</span>
          </div>
          {isDelivery && (
            <div className="flex justify-between text-slate-600">
              <span>Delivery</span>
              <span>{hasQuote ? `$${deliveryFee.toFixed(2)}` : '-'}</span>
            </div>
          )}
          <div className="flex justify-between text-sm font-bold text-slate-900 pt-1 border-t border-slate-200">
            <span>Total</span>
            <span>${total.toFixed(2)}</span>
          </div>

          <button
            onClick={handleCheckout}
            disabled={items.length === 0 || isLoading || (isDelivery && !hasQuote)}
            className="w-full py-2.5 text-white font-medium text-xs mt-2 cursor-pointer bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 disabled:cursor-not-allowed"
          >
            {isLoading ? 'Processing...' : 'Complete Order & Generate Bill'}
          </button>
        </div>
      </div>
    </>
  );
};

export default CartDrawer;
