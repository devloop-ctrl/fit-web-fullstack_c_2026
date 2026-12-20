import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { getTshirts, addToCart } from '../features/StoreSlice';

// Renders the t-shirt catalog with keyword search, price sort, and add-to-cart actions
const Store = () => {
  const dispatch = useDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = (searchParams.get('q') || '').trim().toLowerCase();
  const { tshirts, cart, isLoading, isError, message } = useSelector((state) => state.store);
  const [addedMessage, setAddedMessage] = useState('');
  const [priceSort, setPriceSort] = useState('high');

  const boxStyle = { background: '#fff', border: '1px solid #ccc', padding: '12px', borderRadius: '4px' };
  const inputStyle = { border: '1px solid #999', padding: '6px 8px', background: '#fff' };
  const btnStyle = { border: '1px solid #333', background: '#eee', color: '#111', padding: '6px 12px', cursor: 'pointer', borderRadius: '3px' };

  useEffect(() => {
    dispatch(getTshirts());
  }, [dispatch]);

  const shirts = tshirts
    .filter((shirt) => {
      if (!query) return true;
      return shirt.title.toLowerCase().includes(query);
    })
    .sort((a, b) => (priceSort === 'high' ? Number(b.price) - Number(a.price) : Number(a.price) - Number(b.price)));

  const inCart = (shirt) => cart.find((item) => item._id === shirt._id)?.qty || 0;

  const handleAddToCart = (shirt) => {
    dispatch(addToCart(shirt));
    setAddedMessage(`Added ${shirt.title} to your cart.`);
  };

  return (
    <section>
      <div style={{ ...boxStyle, display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
        <div>
          <h2 style={{ fontSize: '20px', fontWeight: 'bold' }}>T-Shirt Store</h2>
          <p style={{ fontSize: '12px', color: '#555' }}>Training t-shirts designed for workouts.</p>
        </div>

        <select
          id="store-price-sort"
          aria-label="Sort by price"
          value={priceSort}
          onChange={(e) => setPriceSort(e.target.value)}
          style={inputStyle}
        >
          <option value="high">Highest Price</option>
          <option value="low">Lowest Price</option>
        </select>
      </div>

      {query && (
        <div style={{ ...boxStyle, display: 'flex', justifyContent: 'space-between', marginBottom: '12px', fontSize: '13px' }}>
          <span>Showing results for: <b>{searchParams.get('q')}</b></span>
          <button id="clear-search-store" onClick={() => setSearchParams({})} style={btnStyle}>Clear search</button>
        </div>
      )}

      {isError && message && <p style={{ color: 'red', marginBottom: '10px' }}>{message}</p>}
      {addedMessage && <p style={{ color: 'green', marginBottom: '10px' }}>{addedMessage}</p>}
      {isLoading && tshirts.length === 0 && <p>Loading t-shirts...</p>}
      {!isLoading && shirts.length === 0 && <p>No t-shirts available.</p>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '14px' }}>
        {shirts.map((shirt) => (
          <div key={shirt._id} style={{ ...boxStyle, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <img
                src={shirt.image}
                alt={shirt.title}
                style={{ width: '100%', height: '190px', objectFit: 'cover', border: '1px solid #ddd', marginBottom: '8px' }}
              />
              <div style={{ fontWeight: 'bold', fontSize: '14px', marginBottom: '8px' }}>{shirt.title}</div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #eee', paddingTop: '8px' }}>
              <b>${Number(shirt.price).toFixed(2)}</b>
              <button
                id={`add-cart-store-${shirt._id}`}
                data-testid="add-cart-store"
                onClick={() => handleAddToCart(shirt)}
                disabled={inCart(shirt) >= 10}
                style={btnStyle}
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
