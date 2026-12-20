import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';

// Member read-only profile page
const Profile = () => {
  const { user } = useSelector((state) => state.user);

  const boxStyle = { background: '#fff', border: '1px solid #ccc', padding: '16px', maxWidth: '460px', margin: '16px auto', borderRadius: '4px' };
  const inputStyle = { border: '1px solid #999', padding: '6px 8px', width: '100%', marginTop: '4px', background: '#f2f2f2' };
  const btnStyle = { border: '1px solid #333', background: '#eee', color: '#111', padding: '6px 14px', cursor: 'pointer', borderRadius: '3px', textDecoration: 'none' };

  return (
    <section style={boxStyle}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', gap: '8px', flexWrap: 'wrap' }}>
        <h2 style={{ fontSize: '20px', fontWeight: 'bold' }}>User Profile</h2>
        <div style={{ display: 'flex', gap: '8px' }}>
          <Link id="edit-profile-btn" to="/edit-profile" style={btnStyle}>Edit Profile</Link>
          <Link to="/reset-password" style={btnStyle}>Reset Password</Link>
        </div>
      </div>

      <div style={{ marginBottom: '10px' }}>
        <label htmlFor="profile-email">Email</label>
        <input id="profile-email" type="email" value={user.email || ''} readOnly disabled style={inputStyle} />
      </div>

      <div style={{ marginBottom: '10px' }}>
        <label htmlFor="profile-username">Username</label>
        <input id="profile-username" type="text" value={user.username || ''} readOnly disabled style={inputStyle} />
      </div>

      <div style={{ marginBottom: '10px' }}>
        <label htmlFor="profile-phone">Phone</label>
        <input id="profile-phone" type="tel" value={user.phone || ''} readOnly disabled style={inputStyle} />
      </div>
    </section>
  );
};

export default Profile;
