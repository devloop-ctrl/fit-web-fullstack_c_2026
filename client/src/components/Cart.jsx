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

  const boxStyle = { background: '#fff', border: '1px solid #ccc', padding: '16px', marginBottom: '16px', borderRadius: '4px' };
  const btnStyle = { border: '1px solid #333', background: '#eee', color: '#111', padding: '6px 12px', cursor: 'pointer', borderRadius: '3px', textDecoration: 'none' };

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
    <section style={{ maxWidth: '720px', margin: '0 auto' }}>
      <div style={{ ...boxStyle, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ fontSize: '20px', fontWeight: 'bold' }}>Shopping Cart</h2>
          <p style={{ fontSize: '12px', color: '#555' }}>Review your items and complete your order.</p>
        </div>
        <Link to="/store" style={btnStyle}>Back to Store</Link>
      </div>

      {isError && message && <p style={{ color: 'red', marginBottom: '10px' }}>{message}</p>}
      {orderMessage && (
        <div style={{ ...boxStyle, color: 'green', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{orderMessage}</span>
          <Link to="/bills" style={btnStyle}>View Bills</Link>
        </div>
      )}

      <div style={boxStyle}>
        {cart.length === 0 && <p style={{ color: '#666', textAlign: 'center' }}>Your cart is empty.</p>}

        {cart.map((item) => (
          <div key={item._id} style={{ borderBottom: '1px solid #eee', padding: '10px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <b>{item.title}</b>
              <div style={{ fontSize: '12px', color: '#555' }}>${(item.price * item.qty).toFixed(2)}</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <button id={`qty-minus-cart-${item._id}`} data-testid="qty-minus-cart" onClick={() => dispatch(updateCartQty({ _id: item._id, delta: -1 }))} style={btnStyle}>-</button>
              <span>{item.qty}</span>
              <button id={`qty-plus-cart-${item._id}`} data-testid="qty-plus-cart" onClick={() => dispatch(updateCartQty({ _id: item._id, delta: 1 }))} style={btnStyle}>+</button>
              <button id={`remove-cart-${item._id}`} data-testid="remove-cart" onClick={() => dispatch(removeFromCart(item._id))} style={btnStyle}>Remove</button>
            </div>
          </div>
        ))}
      </div>

      {cart.length > 0 && (
        <div style={boxStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', marginBottom: '12px' }}>
            <span>Total</span>
            <span>${total.toFixed(2)}</span>
          </div>
          <button
            id="checkout-cart"
            data-testid="checkout-cart"
            onClick={handleCheckout}
            disabled={isSaving}
            style={{ ...btnStyle, width: '100%' }}
          >
            {isSaving ? 'Processing...' : 'Complete Order & Generate Bill'}
          </button>
        </div>
      )}
    </section>
  );
};

export default Cart;
