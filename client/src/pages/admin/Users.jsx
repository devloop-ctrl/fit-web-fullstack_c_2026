// ============================================================
// Route: /admin/users
// Admin page: add users and see every user (Create, Read).
// Admins cannot edit or delete users.
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getUsers, addUser, resetStatus } from '../../features/UserSlice';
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
  const { users, isLoading, isError, message } = useSelector((state) => state.user);

  // --- Page state ---
  const [showForm, setShowForm] = useState(false);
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
    setForm(emptyForm);
    setShowForm(true);
  };

  // "Save": CREATE (the server checks every rule again)
  const handleSave = async (e) => {
    e.preventDefault();
    const result = await dispatch(addUser(form));

    if (addUser.fulfilled.match(result)) {
      setShowForm(false);
      dispatch(addToast('User added'));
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
                <th className="px-4 py-2">User ID</th>
                <th className="px-4 py-2">Username</th>
                <th className="px-4 py-2">Name</th>
                <th className="px-4 py-2">Email</th>
                <th className="px-4 py-2">Phone</th>
                <th className="px-4 py-2">Role</th>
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
                  <td className="px-4 py-2 font-mono font-bold text-slate-900">{user.userId}</td>
                  <td className="px-4 py-2 font-medium">
                    <span className="flex items-center gap-2">
                      <Avatar user={user} size={24} />{user.username}
                    </span>
                  </td>
                  <td className="px-4 py-2">{user.name}</td>
                  <td className="px-4 py-2">{user.email}</td>
                  <td className="px-4 py-2">{user.phone}</td>
                  <td className="px-4 py-2">{user.role}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ---------------- CREATE form ---------------- */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="bg-white rounded-lg max-w-md w-full p-4 space-y-3 shadow-xl">
            <h3 className="font-bold text-sm">Add User</h3>
            <p className="text-[11px] text-slate-500">The server gives the new user the next User ID.</p>
            {isError && <ErrorBox message={message} />}

            <input name="username" value={form.username} onChange={handleChange} placeholder="Username" required className={inputClass} />
            <input name="name" value={form.name} onChange={handleChange} placeholder="Full name" required className={inputClass} />
            <input name="email" type="email" value={form.email} onChange={handleChange} placeholder="Email" required className={inputClass} />
            <input name="phone" value={form.phone} onChange={handleChange} placeholder="Phone" className={inputClass} />

            <select name="role" value={form.role} onChange={handleChange} className={inputClass}>
              <option value="Member">Member</option>
              <option value="Trainer">Trainer</option>
              <option value="Admin">Admin</option>
            </select>

            {/* Users change their own password later from their profile */}
            <input name="password" type="password" value={form.password} onChange={handleChange} placeholder="Password (min 6 characters)" required className={inputClass} />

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
