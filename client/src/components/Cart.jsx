import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { updateCartQty, removeFromCart, createBill, getTshirts, getShop } from '../features/StoreSlice';
import MapEmbed from './MapEmbed';
import useLiveLocation from '../utils/useLiveLocation';
import { directionsUrl } from '../utils/location';

const Cart = () => {
  // _________
  // STATE & REDUX (Cart items, shop location, delivery method, and live GPS)
  // _________
  const dispatch = useDispatch();
  const user = useSelector((state) => state.user.user);
  const { cart, shop, isSaving, isError, message } = useSelector((state) => state.store);

  const [deliveryMethod, setDeliveryMethod] = useState('pickup');
  const [orderMessage, setOrderMessage] = useState('');
  const isDelivery = deliveryMethod === 'delivery';

  const { location, accuracy, error: locationError } = useLiveLocation(isDelivery);

  // _________
  // EFFECTS (Load shop coordinates for delivery distance preview)
  // _________
  useEffect(() => {
    dispatch(getShop());
  }, [dispatch]);

  // _________
  // TOTALS PREVIEW (Server recalculates final totals and delivery fee on checkout)
  // _________
  const calcDistanceKm = (from, to) => {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const dLat = toRad(to.lat - from.lat);
    const dLng = toRad(to.lng - from.lng);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(from.lat)) * Math.cos(toRad(to.lat)) * Math.sin(dLng / 2) ** 2;
    return Number((2 * 6371 * Math.asin(Math.sqrt(a))).toFixed(1));
  };

  const distanceKm = isDelivery && shop?.location && location ? calcDistanceKm(shop.location, location) : 0;
  const deliveryFee = isDelivery && shop?.location && location ? Number((1 + 0.5 * distanceKm).toFixed(2)) : 0;
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const tax = Number((subtotal * 0.05).toFixed(2));
  const total = Number((subtotal + tax + deliveryFee).toFixed(2));

  // _________
  // HANDLERS (Submit checkout order and refresh t-shirt stock)
  // _________
  const handleCheckout = async () => {
    setOrderMessage('');
    const result = await dispatch(
      createBill({
        userId: user._id,
        items: cart.map((item) => ({ tshirtId: item._id, qty: item.qty })),
        deliveryMethod,
        location: isDelivery ? location : undefined
      })
    );
    if (createBill.fulfilled.match(result)) {
      setOrderMessage(`Order completed! Total: $${Number(result.payload.bill.total).toFixed(2)}`);
      dispatch(getTshirts());
      setDeliveryMethod('pickup');
    }
  };

  // _________
  // RENDER (Cart items + Delivery option + Order summary & checkout button)
  // _________
  return (
    <section className="space-y-6 max-w-3xl mx-auto">
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Shopping Cart</h2>
          <p className="text-xs text-slate-500">Review your items and complete your order.</p>
        </div>
        <Link to="/store" className="px-3 py-1.5 border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-medium flat-btn">
          Back to Store
        </Link>
      </div>

      {isError && (
        <p className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">{message}</p>
      )}
      {orderMessage && (
        <p className="p-2.5 bg-emerald-50 border border-emerald-200 rounded text-xs text-emerald-800">{orderMessage}</p>
      )}

      {/* [SECTION: Cart Items & Delivery Method] */}
      <div className="flat-box p-4 space-y-3">
        {cart.length === 0 && (
          <p className="text-center text-xs text-slate-400 py-8">Your cart is empty.</p>
        )}

        {cart.map((item) => (
          <div key={item._id} className="p-3 border border-slate-200 rounded flex justify-between items-center text-xs">
            <div>
              <p className="font-bold text-slate-900">{item.title}</p>
              <p className="text-slate-500 font-mono">${(item.price * item.qty).toFixed(2)}</p>
            </div>
            {/* [BUTTONS: Cart Item Qty & Remove] */}
            <div className="flex items-center gap-2">
              <button onClick={() => dispatch(updateCartQty({ _id: item._id, delta: -1 }))} className="w-6 h-6 border border-slate-200 hover:bg-slate-100 cursor-pointer">-</button>
              <span className="w-5 text-center font-mono">{item.qty}</span>
              <button onClick={() => dispatch(updateCartQty({ _id: item._id, delta: 1 }))} className="w-6 h-6 border border-slate-200 hover:bg-slate-100 cursor-pointer">+</button>
              <button onClick={() => dispatch(removeFromCart(item._id))} className="ml-2 text-red-600 hover:text-red-800 cursor-pointer">Remove</button>
            </div>
          </div>
        ))}

        {/* [RADIO: Pickup vs Delivery] */}
        {cart.length > 0 && (
          <div className="pt-3 border-t border-slate-200 space-y-2 text-xs">
            <p className="font-bold text-slate-900">Delivery Option</p>
            <label className="flex items-center gap-2 cursor-pointer text-slate-700">
              <input type="radio" name="deliveryMethod" value="pickup" checked={deliveryMethod === 'pickup'} onChange={() => setDeliveryMethod('pickup')} />
              Pick up at the shop (free)
            </label>
            <label className="flex items-center gap-2 cursor-pointer text-slate-700">
              <input type="radio" name="deliveryMethod" value="delivery" checked={deliveryMethod === 'delivery'} onChange={() => setDeliveryMethod('delivery')} />
              Deliver to my location
            </label>

            {isDelivery && (
              <div className="space-y-2 pt-2">
                {locationError && <p className="p-2 bg-red-50 border border-red-200 rounded text-red-700">{locationError}</p>}
                {!location && !locationError && <p className="text-slate-400">Finding your location...</p>}
                {location && (
                  <>
                    <MapEmbed location={location} title="Your delivery location" />
                    <p className="text-slate-500">Your live location (±{accuracy} m)</p>
                    {shop?.location && (
                      <p className="font-semibold text-slate-900">
                        {distanceKm} km from the shop · Delivery ${deliveryFee.toFixed(2)}{' '}
                        <a href={directionsUrl(shop.location, location)} target="_blank" rel="noreferrer" className="underline ml-2 font-normal text-slate-600">
                          Directions
                        </a>
                      </p>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* [SECTION: Order Summary & Checkout Button] */}
      {cart.length > 0 && (
        <div className="flat-box p-4 space-y-2 text-xs">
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
              <span>${deliveryFee.toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between text-sm font-bold text-slate-900 pt-2 border-t border-slate-200">
            <span>Total</span>
            <span>${total.toFixed(2)}</span>
          </div>

          {/* [BUTTON: Complete Order] */}
          <button
            onClick={handleCheckout}
            disabled={isSaving || (isDelivery && !location)}
            className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs flat-btn cursor-pointer disabled:bg-slate-400"
          >
            {isSaving ? 'Processing...' : 'Complete Order & Generate Bill'}
          </button>
        </div>
      )}
    </section>
  );
};

export default Cart;
