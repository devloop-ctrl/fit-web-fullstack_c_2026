import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getTshirts, addTshirt, updateTshirt, deleteTshirt, resetStoreStatus } from '../../features/StoreSlice';

// Renders the admin t-shirt inventory CRUD management page
const AdminTshirts = () => {
  // _________
  // STATE & REDUX (T-shirts list and inline Add/Edit form fields)
  // _________
  const dispatch = useDispatch();
  const { tshirts, isLoading, isSaving, isError, message } = useSelector((state) => state.store);

  const today = new Date().toISOString().split('T')[0];
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [color, setColor] = useState('');
  const [image, setImage] = useState('');
  const [desc, setDesc] = useState('');
  const [releaseDate, setReleaseDate] = useState(today);
  const [isAvailable, setIsAvailable] = useState(true);
  const [statusMessage, setStatusMessage] = useState('');

  // _________
  // EFFECTS (Load t-shirts inventory on mount)
  // _________
  useEffect(() => {
    dispatch(getTshirts());
  }, [dispatch]);

  // _________
  // HANDLERS (Open Add/Edit form, Save t-shirt, Delete t-shirt)
  // _________
  // Resets form fields and opens the inline form to add a new t-shirt
  const handleAdd = () => {
    dispatch(resetStoreStatus());
    setStatusMessage('');
    setEditId(null);
    setTitle('');
    setPrice('');
    setStock('');
    setColor('');
    setImage('');
    setDesc('');
    setReleaseDate(today);
    setIsAvailable(true);
    setShowForm(true);
  };

  // Loads an existing t-shirt into the inline form for editing
  const handleEdit = (tshirt) => {
    dispatch(resetStoreStatus());
    setStatusMessage('');
    setEditId(tshirt._id);
    setTitle(tshirt.title);
    setPrice(tshirt.price);
    setStock(tshirt.stock);
    setColor(tshirt.color || '');
    setImage(tshirt.image || '');
    setDesc(tshirt.desc || '');
    setReleaseDate(tshirt.releaseDate ? new Date(tshirt.releaseDate).toISOString().split('T')[0] : today);
    setIsAvailable(Boolean(tshirt.isAvailable));
    setShowForm(true);
  };

  // Creates a new t-shirt or updates the edited t-shirt on the server
  const handleSave = async (e) => {
    e.preventDefault();
    const data = {
      title,
      price: Number(price),
      stock: Number(stock),
      color,
      image,
      desc,
      releaseDate,
      isAvailable
    };
    const result = await dispatch(editId ? updateTshirt({ ...data, _id: editId }) : addTshirt(data));

    if (addTshirt.fulfilled.match(result) || updateTshirt.fulfilled.match(result)) {
      setShowForm(false);
      setStatusMessage('T-shirt saved.');
    }
  };

  // Deletes a t-shirt directly without a popup
  const handleDelete = async (id) => {
    const result = await dispatch(deleteTshirt(id));
    if (deleteTshirt.fulfilled.match(result)) {
      setStatusMessage('T-shirt deleted.');
    }
  };

  // _________
  // RENDER (Inline Add/Edit form + T-Shirts CRUD table)
  // _________
  return (
    <section className="space-y-4">
      {isError && message && (
        <div className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">{message}</div>
      )}
      {statusMessage && (
        <p className="p-2.5 bg-emerald-50 border border-emerald-200 rounded text-xs text-emerald-800">{statusMessage}</p>
      )}

      {/* [FORM: Add / Edit T-Shirt] */}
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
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
            <input
              value={color}
              onChange={(e) => setColor(e.target.value)}
              placeholder="Color"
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

          <input
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="Description"
            className="w-full px-3 py-1.5 text-xs flat-input"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs text-slate-600 flex items-center gap-2">
              Release date
              <input type="date" value={releaseDate} onChange={(e) => setReleaseDate(e.target.value)} required className="px-2 py-1 text-xs flat-input" />
            </label>

            <label className="flex items-center gap-2 text-xs text-slate-600">
              <input type="checkbox" checked={isAvailable} onChange={(e) => setIsAvailable(e.target.checked)} />
              Available in store
            </label>
          </div>

          <div className="flex justify-end gap-2">
            {/* [BUTTON: cancel-tshirts-admin] */}
            <button id="cancel-tshirts-admin" type="button" onClick={() => setShowForm(false)} className="px-3 py-1.5 border border-slate-200 text-xs flat-btn cursor-pointer">
              Cancel
            </button>
            {/* [BUTTON: save-tshirts-admin] */}
            {/* Change color: edit Tailwind class */}
            {/* Disable button: edit disabled={} */}
            <button id="save-tshirts-admin" data-testid="save-tshirts-admin" type="submit" disabled={isSaving} className="px-4 py-1.5 bg-slate-900 text-white text-xs flat-btn cursor-pointer">
              {isSaving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      )}

      {/* [TABLE: T-Shirts Inventory] */}
      <div className="flat-box overflow-hidden">
        <div className="p-3 border-b border-slate-200 flex justify-between items-center bg-slate-50">
          <span className="font-bold text-xs text-slate-800">T-Shirts ({tshirts.length})</span>
          {/* [BUTTON: add-tshirts-admin] */}
          {/* Change color: edit Tailwind class */}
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
                <th className="px-4 py-2">In Store</th>
                <th className="px-4 py-2">Released</th>
                <th className="px-4 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && tshirts.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-4 py-6 text-center text-slate-400">Loading t-shirts...</td>
                </tr>
              )}
              {!isLoading && tshirts.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-4 py-6 text-center text-slate-400">No t-shirts found.</td>
                </tr>
              )}
              {tshirts.map((tshirt) => (
                <tr key={tshirt._id}>
                  <td className="px-4 py-2 font-medium">
                    {tshirt.title}
                    <span className="block text-[10px] text-slate-400">{tshirt.color}</span>
                  </td>
                  <td className="px-4 py-2">${Number(tshirt.price).toFixed(2)}</td>
                  <td className={`px-4 py-2 ${tshirt.stock === 0 ? 'text-red-600 font-semibold' : ''}`}>{tshirt.stock}</td>
                  <td className="px-4 py-2">{tshirt.isAvailable ? 'Yes' : 'Hidden'}</td>
                  <td className="px-4 py-2 text-slate-500">
                    {tshirt.releaseDate ? new Date(tshirt.releaseDate).toLocaleDateString() : '-'}
                  </td>
                  <td className="px-4 py-2 text-right space-x-2">
                    {/* [BUTTON: edit-tshirts-admin] */}
                    <button id={`edit-tshirts-admin-${tshirt._id}`} onClick={() => handleEdit(tshirt)} className="text-slate-600 hover:text-black cursor-pointer">Edit</button>
                    {/* [BUTTON: delete-tshirts-admin] */}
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

/*
  =============================================================================
  CONNECTED PAGES & FILES FOR admin/Tshirts.jsx (/admin/tshirts)
  =============================================================================
  - client/src/App.jsx                : Defines the /admin/tshirts route (Admin only).
  - client/src/components/Header.jsx  : Navigation link to /admin/tshirts.
  - client/src/components/Store.jsx   : Member store page that displays these t-shirts.
  - client/src/features/StoreSlice.js : Dispatches getTshirts, addTshirt, updateTshirt, deleteTshirt, resetStoreStatus.
  - server/index.js                   : API routes GET/POST /api/tshirts & PUT/DELETE /api/tshirts/:id.
  - server/models/Tshirts.js          : MongoDB schema for tshirts.
*/
