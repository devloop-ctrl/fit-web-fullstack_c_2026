// ============================================================
// Route: /admin/tshirts
// Admin page: CRUD for t-shirts (Create, Read, Update, Delete)
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getTshirts, addTshirt, updateTshirt, deleteTshirt, resetTshirtStatus } from '../../features/TshirtSlice';
import { addToast } from '../../features/ToastSlice';
import ErrorBox from '../../components/ErrorBox';
import { showDate, toInputDate, today } from '../../utils/format';

// ------------------------------------------------------------
// 2. Constants
// ------------------------------------------------------------
const emptyForm = { title: '', price: '', stock: '', color: '', image: '', desc: '', isAvailable: true, releaseDate: '' };
const inputClass = 'w-full px-3 py-1.5 text-xs flat-input';
const labelClass = 'block text-xs text-slate-600';

// ------------------------------------------------------------
// 3. AdminTshirts component
// ------------------------------------------------------------
const AdminTshirts = () => {
  // --- Data from Redux ---
  const dispatch = useDispatch();
  const { tshirts, isLoading, isError, message } = useSelector((state) => state.tshirt);

  // --- Page state ---
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null); // null = creating a new t-shirt
  const [form, setForm] = useState(emptyForm);

  // --- Effects ---
  // READ: load the t-shirts when the page opens
  useEffect(() => {
    dispatch(getTshirts());
  }, [dispatch]);

  // --- Functions ---

  // Update one field when the admin types (checkboxes give true/false)
  const handleChange = (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm({ ...form, [e.target.name]: value });
  };

  // "+ Add T-Shirt": open an empty form (release date = today)
  const handleAdd = () => {
    dispatch(resetTshirtStatus());
    setEditId(null);
    setForm({ ...emptyForm, releaseDate: today() });
    setShowForm(true);
  };

  // "Edit": open the form with the t-shirt's data
  const handleEdit = (tshirt) => {
    dispatch(resetTshirtStatus());
    setEditId(tshirt._id);
    setForm({ ...emptyForm, ...tshirt, releaseDate: toInputDate(tshirt.releaseDate) });
    setShowForm(true);
  };

  // "Save": CREATE or UPDATE (the server checks every rule again)
  const handleSave = async (e) => {
    e.preventDefault();
    const data = { ...form, price: Number(form.price), stock: Number(form.stock) };
    const action = editId ? updateTshirt : addTshirt;
    const result = await dispatch(editId ? updateTshirt({ ...data, _id: editId }) : addTshirt(data));

    if (action.fulfilled.match(result)) {
      setShowForm(false);
      dispatch(addToast('T-Shirt saved'));
    }
  };

  // "Delete": DELETE
  const handleDelete = async (id) => {
    if (!window.confirm('Delete this t-shirt?')) return;

    const result = await dispatch(deleteTshirt(id));
    if (deleteTshirt.fulfilled.match(result)) {
      dispatch(addToast('T-Shirt deleted'));
    }
  };

  // --- Render ---
  return (
    <section className="space-y-4">
      {isError && !showForm && <ErrorBox message={message} />}

      {/* ---------------- READ: t-shirts table ---------------- */}
      <div className="flat-box overflow-hidden">
        <div className="p-3 border-b border-slate-200 flex justify-between items-center bg-slate-50">
          <span className="font-bold text-xs text-slate-800">T-Shirts ({tshirts.length})</span>
          <button onClick={handleAdd} className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white text-xs flat-btn cursor-pointer">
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
                  <td className="px-4 py-2 text-slate-500">{showDate(tshirt.releaseDate)}</td>
                  <td className="px-4 py-2 text-right space-x-2">
                    <button onClick={() => handleEdit(tshirt)} className="text-slate-600 hover:text-black cursor-pointer">Edit</button>
                    <button onClick={() => handleDelete(tshirt._id)} className="text-red-600 hover:text-red-800 cursor-pointer">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ---------------- CREATE / UPDATE form ---------------- */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="bg-white rounded-lg max-w-md w-full p-4 space-y-3 shadow-xl">
            <h3 className="font-bold text-sm">{editId ? 'Edit T-Shirt' : 'Add T-Shirt'}</h3>
            {isError && <ErrorBox message={message} />}

            <input name="title" value={form.title} onChange={handleChange} placeholder="Title" required className={inputClass} />

            <div className="grid grid-cols-2 gap-2">
              <label className={labelClass}>
                Price ($)
                <input name="price" type="number" step="0.01" min="0" value={form.price} onChange={handleChange} required className={`${inputClass} mt-1`} />
              </label>
              <label className={labelClass}>
                Stock
                <input name="stock" type="number" min="0" step="1" value={form.stock} onChange={handleChange} required className={`${inputClass} mt-1`} />
              </label>
            </div>

            <input name="color" value={form.color} onChange={handleChange} placeholder="Color" required className={inputClass} />
            <input name="image" type="url" value={form.image} onChange={handleChange} placeholder="Photo URL" required className={inputClass} />
            <input name="desc" value={form.desc} onChange={handleChange} placeholder="Description" className={inputClass} />

            {/* Date-picker */}
            <label className={labelClass}>
              Release date
              <input name="releaseDate" type="date" value={form.releaseDate} onChange={handleChange} required className={`${inputClass} mt-1`} />
            </label>

            <label className="flex items-center gap-2 text-xs text-slate-600">
              <input name="isAvailable" type="checkbox" checked={form.isAvailable} onChange={handleChange} />
              Available in store
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowForm(false)} className="px-3 py-1.5 border border-slate-200 text-xs cursor-pointer">Cancel</button>
              <button type="submit" disabled={isLoading} className="px-4 py-1.5 bg-slate-900 text-white text-xs cursor-pointer">Save</button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
};

export default AdminTshirts;
