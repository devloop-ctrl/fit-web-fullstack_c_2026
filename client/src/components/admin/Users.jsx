import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getUsers } from '../../features/UserSlice';
import Avatar from '../Avatar';

// Renders the admin read-only table of all registered users
const AdminUsers = () => {
  // _________
  // REDUX & EFFECTS (Fetch read-only list of all users on mount)
  // _________
  const dispatch = useDispatch();
  const { users, isLoading, isError, message } = useSelector((state) => state.user);

  useEffect(() => {
    dispatch(getUsers());
  }, [dispatch]);

  // _________
  // RENDER (Read-Only Users Table)
  // _________
  return (
    <section className="space-y-4">
      {isError && message && (
        <div className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">{message}</div>
      )}

      {/* [TABLE: Read-Only Users] */}
      {/* Read-only table: no edit/delete */}
      <div className="flat-box overflow-hidden">
        <div className="p-3 border-b border-slate-200 bg-slate-50">
          <span className="font-bold text-xs text-slate-800">Users ({users.length})</span>
          <p className="text-[11px] text-slate-500">Read-only view of registered user accounts.</p>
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
                      <Avatar user={user} size={24} />
                      {user.username}
                      {user.showLocation && user.country ? ` (${user.country})` : ''}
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
    </section>
  );
};

export default AdminUsers;

/*
  =============================================================================
  CONNECTED PAGES & FILES FOR admin/Users.jsx (/admin/users)
  =============================================================================
  - client/src/App.jsx               : Defines the /admin/users route (Admin only).
  - client/src/components/Header.jsx : Navigation link to /admin/users.
  - client/src/components/Avatar.jsx : Renders each user's avatar.
  - client/src/features/UserSlice.js : Dispatches getUsers(), reads state.user.users.
  - server/index.js                  : API route GET /api/users.
  - server/models/Users.js           : MongoDB schema for users.
*/
