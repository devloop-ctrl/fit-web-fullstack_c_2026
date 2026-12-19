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
  const [stock, setStock] = useState('');
  const [image, setImage] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  // Load t-shirts inventory on mount
  useEffect(() => {
    dispatch(getTshirts());
  }, [dispatch]);

  // Open the form to add a new t-shirt
  const handleAdd = () => {
    dispatch(resetStoreStatus());
    setStatusMessage('');
    setEditId(null);
    setTitle('');
    setPrice('');
    setStock('');
    setImage('');
    setShowForm(true);
  };

  // Load an existing t-shirt into the form for editing
  const handleEdit = (tshirt) => {
    dispatch(resetStoreStatus());
    setStatusMessage('');
    setEditId(tshirt._id);
    setTitle(tshirt.title);
    setPrice(tshirt.price);
    setStock(tshirt.stock);
    setImage(tshirt.image || '');
    setShowForm(true);
  };

  // Create or update a t-shirt on the server
  const handleSave = async (e) => {
    e.preventDefault();
    const data = {
      title,
      price: Number(price),
      stock: Number(stock),
      image
    };
    const result = await dispatch(editId ? updateTshirt({ ...data, _id: editId }) : addTshirt(data));

    if (addTshirt.fulfilled.match(result) || updateTshirt.fulfilled.match(result)) {
      setShowForm(false);
      setStatusMessage('T-shirt saved.');
    }
  };

  // Delete a t-shirt after confirmation
  const handleDelete = async (id) => {
    if (!window.confirm('Delete this t-shirt?')) return;
    const result = await dispatch(deleteTshirt(id));
    if (deleteTshirt.fulfilled.match(result)) {
      setStatusMessage('T-shirt deleted.');
    }
  };

  return (
    <section className="space-y-4">
      {isError && message && (
        <div className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">{message}</div>
      )}
      {statusMessage && (
        <p className="p-2.5 bg-emerald-50 border border-emerald-200 rounded text-xs text-emerald-800">{statusMessage}</p>
      )}

      {/* Add / Edit T-Shirt form */}
      {showForm && (
        <form onSubmit={handleSave} className="flat-box p-4 space-y-3">
          <h3 className="font-bold text-sm text-slate-900">{editId ? 'Edit T-Shirt' : 'Add T-Shirt'}</h3>

          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title"
            required
            className="w-full px-3 py-1.5 text-xs flat-input"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="number"
              step="0.01"
              min="0"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="Price ($)"
              required
              className="w-full px-3 py-1.5 text-xs flat-input"
            />
            <input
              type="number"
              min="0"
              step="1"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              placeholder="Stock"
              required
              className="w-full px-3 py-1.5 text-xs flat-input"
            />
          </div>

          <input
            type="url"
            value={image}
            onChange={(e) => setImage(e.target.value)}
            placeholder="Photo URL"
            required
            className="w-full px-3 py-1.5 text-xs flat-input"
          />

          <div className="flex justify-end gap-2">
            <button id="cancel-tshirts-admin" type="button" onClick={() => setShowForm(false)} className="px-3 py-1.5 border border-slate-200 text-xs flat-btn cursor-pointer">
              Cancel
            </button>
            <button id="save-tshirts-admin" data-testid="save-tshirts-admin" type="submit" disabled={isSaving} className="px-4 py-1.5 bg-slate-900 text-white text-xs flat-btn cursor-pointer">
              {isSaving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      )}

      {/* T-Shirts CRUD table */}
      <div className="flat-box overflow-hidden">
        <div className="p-3 border-b border-slate-200 flex justify-between items-center bg-slate-50">
          <span className="font-bold text-xs text-slate-800">T-Shirts ({tshirts.length})</span>
          <button id="add-tshirts-admin" data-testid="add-tshirts-admin" onClick={handleAdd} className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white text-xs flat-btn cursor-pointer">
            + Add T-Shirt
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-4 py-2">Shirt</th>
                <th className="px-4 py-2">Price</th>
                <th className="px-4 py-2">Stock</th>
                <th className="px-4 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && tshirts.length === 0 && (
                <tr>
                  <td colSpan="4" className="px-4 py-6 text-center text-slate-400">Loading t-shirts...</td>
                </tr>
              )}
              {!isLoading && tshirts.length === 0 && (
                <tr>
                  <td colSpan="4" className="px-4 py-6 text-center text-slate-400">No t-shirts found.</td>
                </tr>
              )}
              {tshirts.map((tshirt) => (
                <tr key={tshirt._id}>
                  <td className="px-4 py-2 font-medium">{tshirt.title}</td>
                  <td className="px-4 py-2">${tshirt.price}</td>
                  <td className={`px-4 py-2 ${tshirt.stock === 0 ? 'text-red-600 font-semibold' : ''}`}>{tshirt.stock}</td>
                  <td className="px-4 py-2 text-right space-x-2">
                    <button id={`edit-tshirts-admin-${tshirt._id}`} onClick={() => handleEdit(tshirt)} className="text-slate-600 hover:text-black cursor-pointer">Edit</button>
                    <button id={`delete-tshirts-admin-${tshirt._id}`} onClick={() => handleDelete(tshirt._id)} className="text-red-600 hover:text-red-800 cursor-pointer">Delete</button>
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
