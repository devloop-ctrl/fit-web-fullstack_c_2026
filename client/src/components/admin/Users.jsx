import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getUsers } from '../../features/UserSlice';

// Renders the admin read-only table of all registered users
const AdminUsers = () => {
  const dispatch = useDispatch();
  const { users, isLoading, isError, message } = useSelector((state) => state.user);

  const boxStyle = { background: '#fff', border: '1px solid #ccc', padding: '16px', marginBottom: '16px', borderRadius: '4px' };
  const cellStyle = { border: '1px solid #ccc', padding: '8px', textAlign: 'left' };

  useEffect(() => {
    dispatch(getUsers());
  }, [dispatch]);

  return (
    <section>
      {isError && message && <p style={{ color: 'red', marginBottom: '10px' }}>{message}</p>}

      <div style={boxStyle}>
        <h2 style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '4px' }}>Users ({users.length})</h2>
        <p style={{ fontSize: '12px', color: '#555', marginBottom: '12px' }}>Read-only view of registered user accounts.</p>

        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: '#f2f2f2' }}>
              <th style={cellStyle}>User ID</th>
              <th style={cellStyle}>Username</th>
              <th style={cellStyle}>Name</th>
              <th style={cellStyle}>Email</th>
              <th style={cellStyle}>Phone</th>
              <th style={cellStyle}>Role</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && users.length === 0 && (
              <tr><td colSpan="6" style={{ ...cellStyle, textAlign: 'center' }}>Loading users...</td></tr>
            )}
            {!isLoading && users.length === 0 && (
              <tr><td colSpan="6" style={{ ...cellStyle, textAlign: 'center' }}>No users found.</td></tr>
            )}
            {users.map((user) => (
              <tr key={user._id}>
                <td style={cellStyle}><b>{user.userId}</b></td>
                <td style={cellStyle}>{user.username}</td>
                <td style={cellStyle}>{user.name}</td>
                <td style={cellStyle}>{user.email}</td>
                <td style={cellStyle}>{user.phone}</td>
                <td style={cellStyle}>{user.role}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};

export default AdminUsers;
