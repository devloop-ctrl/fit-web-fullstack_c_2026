import { useEffect, useState } from 'react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3002';

// Admin page for viewing and editing workout names directly inline
const AdminWorkoutUpdate = () => {
  const [workouts, setWorkouts] = useState([]);
  const [names, setNames] = useState({});
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const boxStyle = { background: '#fff', border: '1px solid #ccc', padding: '16px', marginBottom: '16px', borderRadius: '4px' };
  const inputStyle = { border: '1px solid #999', padding: '5px 8px', width: '100%', background: '#fff' };
  const btnStyle = { border: '1px solid #333', background: '#eee', color: '#111', padding: '5px 12px', cursor: 'pointer', borderRadius: '3px', fontSize: '12px' };
  const cellStyle = { border: '1px solid #ccc', padding: '8px', textAlign: 'left' };

  useEffect(() => {
    const loadWorkouts = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await axios.get(`${API_URL}/api/workouts`);
        setWorkouts(res.data);
        const initialNames = {};
        res.data.forEach((w) => {
          initialNames[w._id] = w.name;
        });
        setNames(initialNames);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load workouts.');
      }
      setLoading(false);
    };
    loadWorkouts();
  }, []);

  const handleSave = async (id) => {
    setMessage('');
    setError('');
    const updatedName = String(names[id] || '').trim();
    if (!updatedName) {
      setError('Workout name cannot be empty.');
      return;
    }

    try {
      const res = await axios.put(`${API_URL}/api/workouts/${id}`, { name: updatedName });
      setWorkouts((prev) => prev.map((item) => (item._id === id ? res.data.workout : item)));
      setMessage('Workout updated successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update workout.');
    }
  };

  return (
    <section style={boxStyle}>
      <h2 style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '12px' }}>Update Workouts ({workouts.length})</h2>

      {error && <p style={{ color: 'red', marginBottom: '10px' }}>{error}</p>}
      {message && <p style={{ color: 'green', marginBottom: '10px' }}>{message}</p>}

      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
        <thead>
          <tr style={{ background: '#f2f2f2' }}>
            <th style={cellStyle}>Workout Name</th>
            <th style={cellStyle}>Action</th>
          </tr>
        </thead>
        <tbody>
          {loading && workouts.length === 0 && (
            <tr><td colSpan="2" style={{ ...cellStyle, textAlign: 'center' }}>Loading workouts...</td></tr>
          )}
          {!loading && workouts.length === 0 && (
            <tr><td colSpan="2" style={{ ...cellStyle, textAlign: 'center' }}>No workouts found.</td></tr>
          )}
          {workouts.map((workout) => (
            <tr key={workout._id}>
              <td style={cellStyle}>
                <input
                  type="text"
                  value={names[workout._id] ?? workout.name}
                  onChange={(e) => setNames({ ...names, [workout._id]: e.target.value })}
                  style={inputStyle}
                />
              </td>
              <td style={cellStyle}>
                <button type="button" onClick={() => handleSave(workout._id)} style={btnStyle}>
                  Save
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
};

export default AdminWorkoutUpdate;
