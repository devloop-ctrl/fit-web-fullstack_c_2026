import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';

// Admin read-only profile page
const AdminProfile = () => {
  const { user } = useSelector((state) => state.user);

  const boxStyle = { background: '#fff', border: '1px solid #ccc', padding: '16px', maxWidth: '460px', margin: '16px auto', borderRadius: '4px' };
  const inputStyle = { border: '1px solid #999', padding: '6px 8px', width: '100%', marginTop: '4px', background: '#f2f2f2' };
  const btnStyle = { border: '1px solid #333', background: '#eee', color: '#111', padding: '6px 14px', cursor: 'pointer', borderRadius: '3px', textDecoration: 'none' };

  return (
    <section style={boxStyle}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', gap: '8px', flexWrap: 'wrap' }}>
        <h2 style={{ fontSize: '20px', fontWeight: 'bold' }}>Admin Profile</h2>
        <div style={{ display: 'flex', gap: '8px' }}>
          <Link id="admin-edit-profile-btn" to="/admin/edit-profile" style={btnStyle}>Edit Profile</Link>
          <Link to="/reset-password" style={btnStyle}>Reset Password</Link>
        </div>
      </div>

      <div style={{ marginBottom: '10px' }}>
        <label htmlFor="admin-profile-email">Email</label>
        <input id="admin-profile-email" type="email" value={user.email || ''} readOnly disabled style={inputStyle} />
      </div>

      <div style={{ marginBottom: '10px' }}>
        <label htmlFor="admin-profile-username">Username</label>
        <input id="admin-profile-username" type="text" value={user.username || ''} readOnly disabled style={inputStyle} />
      </div>

      <div style={{ marginBottom: '10px' }}>
        <label htmlFor="admin-profile-phone">Phone</label>
        <input id="admin-profile-phone" type="tel" value={user.phone || ''} readOnly disabled style={inputStyle} />
      </div>

      <div style={{ marginBottom: '10px' }}>
        <label htmlFor="admin-profile-role">Role</label>
        <input id="admin-profile-role" type="text" value={user.role || 'admin'} readOnly disabled style={inputStyle} />
      </div>
    </section>
  );
};

export default AdminProfile;
