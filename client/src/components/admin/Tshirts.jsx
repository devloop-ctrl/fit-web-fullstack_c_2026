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

  useEffect(() => {
    dispatch(getTshirts());
  }, [dispatch]);

  const handleAdd = () => {
    dispatch(resetStoreStatus());
    setStatusMessage('');
    setEditId(null);
    setTitle('');
    setPrice('');
    setImage('');
    setShowForm(true);
  };

  const handleEdit = (tshirt) => {
    dispatch(resetStoreStatus());
    setStatusMessage('');
    setEditId(tshirt._id);
    setTitle(tshirt.title);
    setPrice(tshirt.price);
    setImage(tshirt.image || '');
    setShowForm(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const data = { title, price: Number(price), image };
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
      {isError && message && <p className="error-msg">{message}</p>}
      {statusMessage && <p className="success-msg">{statusMessage}</p>}

      {showForm && (
        <form onSubmit={handleSave} className="section">
          <h3 className="section-title">{editId ? 'Edit T-Shirt' : 'Add T-Shirt'}</h3>

          <div className="form-group">
            <label className="label">Title</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" required className="input" />
          </div>
          <div className="form-group">
            <label className="label">Price ($)</label>
            <input type="number" step="0.01" min="0" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Price ($)" required className="input" />
          </div>
          <div className="form-group">
            <label className="label">Photo URL</label>
            <input type="url" value={image} onChange={(e) => setImage(e.target.value)} placeholder="Photo URL" required className="input" />
          </div>

          <div className="form-actions">
            <button id="save-tshirts-admin" data-testid="save-tshirts-admin" type="submit" disabled={isSaving} className="btn btn-primary">
              {isSaving ? 'Saving...' : 'Save'}
            </button>
            <button id="cancel-tshirts-admin" type="button" onClick={() => setShowForm(false)} className="btn btn-cancel">
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="section">
        <div className="row-between mb-md">
          <h2 className="page-title">T-Shirts ({tshirts.length})</h2>
          <button id="add-tshirts-admin" data-testid="add-tshirts-admin" onClick={handleAdd} className="btn btn-primary btn-sm">
            + Add T-Shirt
          </button>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Shirt</th>
                <th>Price</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && tshirts.length === 0 && (
                <tr><td colSpan="3" className="text-center">Loading t-shirts...</td></tr>
              )}
              {!isLoading && tshirts.length === 0 && (
                <tr><td colSpan="3" className="text-center">No t-shirts found.</td></tr>
              )}
              {tshirts.map((tshirt) => (
                <tr key={tshirt._id}>
                  <td>{tshirt.title}</td>
                  <td>${tshirt.price}</td>
                  <td className="nowrap">
                    <div className="row">
                      <button id={`edit-tshirts-admin-${tshirt._id}`} onClick={() => handleEdit(tshirt)} className="btn btn-sm btn-edit">Edit</button>
                      <button id={`delete-tshirts-admin-${tshirt._id}`} onClick={() => handleDelete(tshirt._id)} className="btn btn-sm btn-delete">Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};

export default AdminTshirts;
