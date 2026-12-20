import { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { updateCartQty, removeFromCart, createBill } from '../features/StoreSlice';

// Renders the shopping cart items, total, and checkout button
const Cart = () => {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.user.user);
  const { cart, isSaving, isError, message } = useSelector((state) => state.store);
  const [orderMessage, setOrderMessage] = useState('');

  const total = Number(cart.reduce((sum, item) => sum + item.price * item.qty, 0).toFixed(2));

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
    }
  };

  return (
    <section className="page-medium">
      <div className="section row-between">
        <div>
          <h2 className="page-title">Shopping Cart</h2>
          <p className="muted-text">Review your items and complete your order.</p>
        </div>
        <Link to="/store" className="btn">Back to Store</Link>
      </div>

      {isError && message && <p className="error-msg">{message}</p>}
      {orderMessage && (
        <div className="success-msg row-between">
          <span>{orderMessage}</span>
          <Link to="/bills" className="btn btn-sm">View Bills</Link>
        </div>
      )}

      <div className="section">
        {cart.length === 0 && <p className="muted-text text-center">Your cart is empty.</p>}

        {cart.map((item) => (
          <div key={item._id} className="cart-item">
            <div>
              <b>{item.title}</b>
              <div className="muted-text">${(item.price * item.qty).toFixed(2)}</div>
            </div>
            <div className="row">
              <button id={`qty-minus-cart-${item._id}`} data-testid="qty-minus-cart" onClick={() => dispatch(updateCartQty({ _id: item._id, delta: -1 }))} className="btn btn-sm">-</button>
              <span>{item.qty}</span>
              <button id={`qty-plus-cart-${item._id}`} data-testid="qty-plus-cart" onClick={() => dispatch(updateCartQty({ _id: item._id, delta: 1 }))} className="btn btn-sm">+</button>
              <button id={`remove-cart-${item._id}`} data-testid="remove-cart" onClick={() => dispatch(removeFromCart(item._id))} className="btn btn-sm btn-delete">Remove</button>
            </div>
          </div>
        ))}
      </div>

      {cart.length > 0 && (
        <div className="section">
          <div className="row-between mb-md">
            <b>Total</b>
            <b>${total.toFixed(2)}</b>
          </div>
          <button
            id="checkout-cart"
            data-testid="checkout-cart"
            onClick={handleCheckout}
            disabled={isSaving}
            className="btn btn-primary btn-full"
          >
            {isSaving ? 'Processing...' : 'Complete Order & Generate Bill'}
          </button>
        </div>
      )}
    </section>
  );
};

export default Cart;
