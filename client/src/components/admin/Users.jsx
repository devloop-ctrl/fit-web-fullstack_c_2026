import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getUsers } from '../../features/UserSlice';

// Renders the admin read-only table of all registered users
const AdminUsers = () => {
  const dispatch = useDispatch();
  const { users, isLoading, isError, message } = useSelector((state) => state.user);

  useEffect(() => {
    dispatch(getUsers());
  }, [dispatch]);

  return (
    <section>
      {isError && message && <p className="error-msg">{message}</p>}

      <div className="section">
        <h2 className="page-title">Users ({users.length})</h2>
        <p className="muted-text mb-md">Read-only view of registered user accounts.</p>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>User ID</th>
                <th>Username</th>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Role</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && users.length === 0 && (
                <tr><td colSpan="6" className="text-center">Loading users...</td></tr>
              )}
              {!isLoading && users.length === 0 && (
                <tr><td colSpan="6" className="text-center">No users found.</td></tr>
              )}
              {users.map((user) => (
                <tr key={user._id}>
                  <td><b>{user.userId}</b></td>
                  <td>{user.username}</td>
                  <td>{user.name}</td>
                  <td>{user.email}</td>
                  <td>{user.phone}</td>
                  <td><span className="badge">{user.role}</span></td>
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
