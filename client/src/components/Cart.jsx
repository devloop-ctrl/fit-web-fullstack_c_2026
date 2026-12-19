import { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { updateCartQty, removeFromCart, createBill, getTshirts } from '../features/StoreSlice';

// Renders the shopping cart items, total, and checkout button
const Cart = () => {
  // _________
  // STATE & REDUX (Cart items, user info, and order status)
  // _________
  const dispatch = useDispatch();
  const user = useSelector((state) => state.user.user);
  const { cart, isSaving, isError, message } = useSelector((state) => state.store);
  const [orderMessage, setOrderMessage] = useState('');

  // _________
  // TOTAL CALCULATION (Sum of item prices x quantities, no tax or delivery fee)
  // _________
  // Total formula: edit calculation here
  const total = Number(cart.reduce((sum, item) => sum + item.price * item.qty, 0).toFixed(2));

  // _________
  // HANDLERS (Submit checkout order and refresh t-shirt stock)
  // _________
  // Sends the cart items to create a bill and refreshes store stock
  const handleCheckout = async () => {
    setOrderMessage('');
    const result = await dispatch(
      createBill({
        email: user.email,
        userId: user._id,
        items: cart.map((item) => ({ tshirtId: item._id, qty: item.qty })),
        total
      })
    );
    if (createBill.fulfilled.match(result)) {
      const billCode = result.payload.bill.billId || result.payload.bill._id;
      setOrderMessage(`Order completed! Bill ID: ${billCode} — Total: $${Number(result.payload.bill.total).toFixed(2)}`);
      dispatch(getTshirts());
    }
  };

  // _________
  // RENDER (Cart items + Total summary & checkout button)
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

      {isError && message && (
        <div className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">{message}</div>
      )}
      {orderMessage && (
        <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded text-xs text-emerald-800 flex items-center justify-between gap-2">
          <span>{orderMessage}</span>
          <Link to="/bills" className="underline font-semibold text-emerald-900 shrink-0">View Bills</Link>
        </div>
      )}

      {/* [SECTION: Cart Items] */}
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
            {/* [BUTTONS: qty-minus-cart, qty-plus-cart, remove-cart] */}
            <div className="flex items-center gap-2">
              <button id={`qty-minus-cart-${item._id}`} data-testid="qty-minus-cart" onClick={() => dispatch(updateCartQty({ _id: item._id, delta: -1 }))} className="w-6 h-6 border border-slate-200 hover:bg-slate-100 cursor-pointer">-</button>
              <span className="w-5 text-center font-mono">{item.qty}</span>
              <button id={`qty-plus-cart-${item._id}`} data-testid="qty-plus-cart" onClick={() => dispatch(updateCartQty({ _id: item._id, delta: 1 }))} className="w-6 h-6 border border-slate-200 hover:bg-slate-100 cursor-pointer">+</button>
              <button id={`remove-cart-${item._id}`} data-testid="remove-cart" onClick={() => dispatch(removeFromCart(item._id))} className="ml-2 text-red-600 hover:text-red-800 cursor-pointer">Remove</button>
            </div>
          </div>
        ))}
      </div>

      {/* [SECTION: Total Summary & Checkout Button] */}
      {cart.length > 0 && (
        <div className="flat-box p-4 space-y-3 text-xs">
          <div className="flex justify-between text-sm font-bold text-slate-900">
            <span>Total</span>
            <span>${total.toFixed(2)}</span>
          </div>

          {/* [BUTTON: checkout-cart] */}
          {/* Change color: edit Tailwind class */}
          {/* Disable button: edit disabled={} */}
          <button
            id="checkout-cart"
            data-testid="checkout-cart"
            onClick={handleCheckout}
            disabled={isSaving}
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

/*
  =============================================================================
  CONNECTED PAGES & FILES FOR Cart.jsx (/cart)
  =============================================================================
  - client/src/App.jsx                    : Defines the /cart route (Member only).
  - client/src/components/Store.jsx       : Adds items to cart & links to /cart.
  - client/src/components/Profile.jsx     : Displays the member's completed bills/orders.
  - client/src/components/admin/Bills.jsx : Admin view of all created bills.
  - client/src/features/StoreSlice.js     : Dispatches updateCartQty(), removeFromCart(), createBill(), getTshirts().
  - client/src/features/UserSlice.js      : Reads logged-in user (user._id).
  - server/index.js                       : API route POST /api/bills (reduces tshirt stock & creates bill).
  - server/models/Bills.js                : MongoDB schema for bills.
*/
