// ============================================================
// Route: /admin/users
// Admin page: CRUD for users (Create, Read, Update, Delete)
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getUsers, addUser, updateUser, deleteUser, resetStatus } from '../../features/UserSlice';
import { addToast } from '../../features/ToastSlice';
import ErrorBox from '../../components/ErrorBox';
import Avatar from '../../components/Avatar';

// ------------------------------------------------------------
// 2. Constants
// ------------------------------------------------------------
const emptyForm = { username: '', name: '', email: '', phone: '', role: 'Member', password: '' };
const inputClass = 'w-full px-3 py-1.5 text-xs flat-input';

// ------------------------------------------------------------
// 3. AdminUsers component
// ------------------------------------------------------------
const AdminUsers = () => {
  // --- Data from Redux ---
  const dispatch = useDispatch();
  const { user: me, users, isLoading, isError, message } = useSelector((state) => state.user);

  // --- Page state ---
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null); // null = creating a new user
  const [form, setForm] = useState(emptyForm);

  // --- Effects ---
  // READ: load the users when the page opens
  useEffect(() => {
    dispatch(getUsers());
  }, [dispatch]);

  // --- Functions ---

  // Update one field when the admin types
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // "+ Add User": open an empty form
  const handleAdd = () => {
    dispatch(resetStatus());
    setEditId(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  // "Edit": open the form with the user's details (the password is not edited here)
  const handleEdit = (user) => {
    dispatch(resetStatus());
    setEditId(user._id);
    setForm({ ...emptyForm, username: user.username, name: user.name, email: user.email, phone: user.phone, role: user.role });
    setShowForm(true);
  };

  // "Save": CREATE or UPDATE (the server checks every rule again)
  const handleSave = async (e) => {
    e.preventDefault();
    const { name, email, phone, role } = form;
    const action = editId ? updateUser : addUser;
    const result = await dispatch(editId ? updateUser({ _id: editId, name, email, phone, role }) : addUser(form));

    if (action.fulfilled.match(result)) {
      setShowForm(false);
      dispatch(addToast('User saved'));
    }
  };

  // "Delete": DELETE (the server also deletes the user's records and protects the last Admin)
  const handleDelete = async (user) => {
    if (!window.confirm(`Delete ${user.username}? Their measurement records are deleted too.`)) return;

    const result = await dispatch(deleteUser(user._id));
    if (deleteUser.fulfilled.match(result)) {
      dispatch(addToast(result.payload.message));
    }
  };

  // --- Render ---
  return (
    <section className="space-y-4">
      {isError && !showForm && <ErrorBox message={message} />}

      {/* ---------------- READ: users table ---------------- */}
      <div className="flat-box overflow-hidden">
        <div className="p-3 border-b border-slate-200 flex justify-between items-center bg-slate-50">
          <span className="font-bold text-xs text-slate-800">Users ({users.length})</span>
          <button onClick={handleAdd} className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white text-xs flat-btn cursor-pointer">
            + Add User
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-4 py-2">Username</th>
                <th className="px-4 py-2">Name</th>
                <th className="px-4 py-2">Email</th>
                <th className="px-4 py-2">Phone</th>
                <th className="px-4 py-2">Role</th>
                <th className="px-4 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && users.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-4 py-6 text-center text-slate-400">Loading users...</td>
                </tr>
              )}
              {!isLoading && users.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-4 py-6 text-center text-slate-400">No users found.</td>
                </tr>
              )}

              {users.map((user) => (
                <tr key={user._id}>
                  <td className="px-4 py-2 font-medium">
                    <span className="flex items-center gap-2">
                      <Avatar user={user} size={24} />{user.username}
                    </span>
                  </td>
                  <td className="px-4 py-2">{user.name}</td>
                  <td className="px-4 py-2">{user.email}</td>
                  <td className="px-4 py-2">{user.phone}</td>
                  <td className="px-4 py-2">{user.role}</td>
                  <td className="px-4 py-2 text-right space-x-2">
                    <button onClick={() => handleEdit(user)} className="text-slate-600 hover:text-black cursor-pointer">Edit</button>
                    {/* You cannot delete your own account */}
                    {user._id !== me._id && (
                      <button onClick={() => handleDelete(user)} className="text-red-600 hover:text-red-800 cursor-pointer">Delete</button>
                    )}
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
            <h3 className="font-bold text-sm">{editId ? `Edit ${form.username}` : 'Add User'}</h3>
            {isError && <ErrorBox message={message} />}

            {/* The username cannot change after the account is created */}
            {!editId && (
              <input name="username" value={form.username} onChange={handleChange} placeholder="Username" required className={inputClass} />
            )}
            <input name="name" value={form.name} onChange={handleChange} placeholder="Full name" required className={inputClass} />
            <input name="email" type="email" value={form.email} onChange={handleChange} placeholder="Email" required className={inputClass} />
            <input name="phone" value={form.phone} onChange={handleChange} placeholder="Phone" className={inputClass} />

            <select name="role" value={form.role} onChange={handleChange} className={inputClass}>
              <option value="Member">Member</option>
              <option value="Trainer">Trainer</option>
              <option value="Admin">Admin</option>
            </select>

            {/* The password is only set when creating; members change it from their profile */}
            {!editId && (
              <input name="password" type="password" value={form.password} onChange={handleChange} placeholder="Password (min 6 characters)" required className={inputClass} />
            )}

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

export default AdminUsers;
