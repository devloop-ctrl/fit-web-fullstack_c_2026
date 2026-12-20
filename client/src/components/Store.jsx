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
      <div className="section row-between">
        <div>
          <h2 className="page-title">T-Shirt Store</h2>
          <p className="muted-text">Training t-shirts designed for workouts.</p>
        </div>

        <select
          id="store-price-sort"
          aria-label="Sort by price"
          value={priceSort}
          onChange={(e) => setPriceSort(e.target.value)}
          className="select input-sm"
        >
          <option value="high">Highest Price</option>
          <option value="low">Lowest Price</option>
        </select>
      </div>

      {query && (
        <div className="section row-between">
          <span>Showing results for: <b>{searchParams.get('q')}</b></span>
          <button id="clear-search-store" onClick={() => setSearchParams({})} className="btn btn-sm btn-cancel">
            Clear search
          </button>
        </div>
      )}

      {isError && message && <p className="error-msg">{message}</p>}
      {addedMessage && <p className="success-msg">{addedMessage}</p>}
      {isLoading && tshirts.length === 0 && <p>Loading t-shirts...</p>}
      {!isLoading && shirts.length === 0 && <p>No t-shirts available.</p>}

      <div className="grid-3">
        {shirts.map((shirt) => (
          <div key={shirt._id} className="product-card">
            <div>
              <img src={shirt.image} alt={shirt.title} className="product-img" />
              <h3>{shirt.title}</h3>
            </div>

            <div className="product-footer">
              <b>${Number(shirt.price).toFixed(2)}</b>
              <button
                id={`add-cart-store-${shirt._id}`}
                data-testid="add-cart-store"
                onClick={() => handleAddToCart(shirt)}
                disabled={inCart(shirt) >= 10}
                className="btn btn-sm btn-primary"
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
