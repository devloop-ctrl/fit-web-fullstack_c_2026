import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getTshirts, addTshirt, updateTshirt, deleteTshirt, resetStoreStatus } from '../../features/StoreSlice';

// Renders the admin t-shirt inventory CRUD management page
const AdminTshirts = () => {
  const dispatch = useDispatch();
  const { tshirts, isLoading, isSaving, isError, message } = useSelector((state) => state.store);

  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [image, setImage] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [formError, setFormError] = useState('');

  const boxStyle = { background: '#fff', border: '1px solid #ccc', padding: '16px', marginBottom: '16px', borderRadius: '4px' };
  const inputStyle = { border: '1px solid #999', padding: '6px 8px', width: '100%', marginTop: '4px', background: '#fff' };
  const btnStyle = { border: '1px solid #333', background: '#eee', color: '#111', padding: '5px 12px', cursor: 'pointer', borderRadius: '3px', fontSize: '12px' };
  const cellStyle = { border: '1px solid #ccc', padding: '8px', textAlign: 'left' };

  useEffect(() => {
    dispatch(getTshirts());
  }, [dispatch]);

  const handleAdd = () => {
    dispatch(resetStoreStatus());
    setStatusMessage('');
    setFormError('');
    setEditId(null);
    setTitle('');
    setPrice('');
    setImage('');
    setShowForm(true);
  };

  const handleEdit = (tshirt) => {
    dispatch(resetStoreStatus());
    setStatusMessage('');
    setFormError('');
    setEditId(tshirt._id);
    setTitle(tshirt.title);
    setPrice(tshirt.price);
    setImage(tshirt.image || '');
    setShowForm(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!title.trim()) {
      setFormError('Title is required.');
      return;
    }
    if (/\d/.test(title)) {
      setFormError('Title cannot contain numbers.');
      return;
    }
    if (!price || Number(price) <= 0) {
      setFormError('Price must be greater than 0.');
      return;
    }
    if (!image.trim()) {
      setFormError('Photo URL is required.');
      return;
    }

    const data = { title: title.trim(), price: Number(price), image: image.trim() };
    const result = await dispatch(editId ? updateTshirt({ ...data, _id: editId }) : addTshirt(data));

    if (addTshirt.fulfilled.match(result) || updateTshirt.fulfilled.match(result)) {
      setShowForm(false);
      setStatusMessage('T-shirt saved.');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this t-shirt?')) return;
    const result = await dispatch(deleteTshirt(id));
    if (deleteTshirt.fulfilled.match(result)) {
      setStatusMessage('T-shirt deleted.');
    }
  };

  return (
    <section>
      {isError && message && <p style={{ color: 'red', marginBottom: '10px' }}>{message}</p>}
      {statusMessage && <p style={{ color: 'green', marginBottom: '10px' }}>{statusMessage}</p>}

      {showForm && (
        <form onSubmit={handleSave} noValidate style={boxStyle}>
          <h3 style={{ fontWeight: 'bold', marginBottom: '10px' }}>{editId ? 'Edit T-Shirt' : 'Add T-Shirt'}</h3>
          {formError && <p style={{ color: 'red', marginBottom: '10px' }}>{formError}</p>}

          <div style={{ marginBottom: '10px' }}>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title (letters only)" required style={inputStyle} />
          </div>
          <div style={{ marginBottom: '10px' }}>
            <input type="number" step="0.01" min="0.01" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Price ($) - must be > 0" required style={inputStyle} />
          </div>
          <div style={{ marginBottom: '12px' }}>
            <input type="url" value={image} onChange={(e) => setImage(e.target.value)} placeholder="Photo URL" required style={inputStyle} />
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button id="save-tshirts-admin" data-testid="save-tshirts-admin" type="submit" disabled={isSaving} style={btnStyle}>
              {isSaving ? 'Saving...' : 'Save'}
            </button>
            <button id="cancel-tshirts-admin" type="button" onClick={() => setShowForm(false)} style={btnStyle}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div style={boxStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 'bold' }}>T-Shirts ({tshirts.length})</h2>
          <button id="add-tshirts-admin" data-testid="add-tshirts-admin" onClick={handleAdd} style={btnStyle}>
            + Add T-Shirt
          </button>
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: '#f2f2f2' }}>
              <th style={cellStyle}>Shirt</th>
              <th style={cellStyle}>Price</th>
              <th style={cellStyle}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && tshirts.length === 0 && (
              <tr><td colSpan="3" style={{ ...cellStyle, textAlign: 'center' }}>Loading t-shirts...</td></tr>
            )}
            {!isLoading && tshirts.length === 0 && (
              <tr><td colSpan="3" style={{ ...cellStyle, textAlign: 'center' }}>No t-shirts found.</td></tr>
            )}
            {tshirts.map((tshirt) => (
              <tr key={tshirt._id}>
                <td style={cellStyle}>{tshirt.title}</td>
                <td style={cellStyle}>${tshirt.price}</td>
                <td style={cellStyle}>
                  <button id={`edit-tshirts-admin-${tshirt._id}`} onClick={() => handleEdit(tshirt)} style={{ ...btnStyle, marginRight: '6px' }}>Edit</button>
                  <button id={`delete-tshirts-admin-${tshirt._id}`} onClick={() => handleDelete(tshirt._id)} style={btnStyle}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};

export default AdminTshirts;
