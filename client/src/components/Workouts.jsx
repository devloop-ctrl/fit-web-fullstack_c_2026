import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3002';

// User page to view all workouts, select them with checkboxes, and see selected workouts table
const Workouts = () => {
  const user = useSelector((state) => state.user.user);
  const [workouts, setWorkouts] = useState([]);
  const [selectedWorkouts, setSelectedWorkouts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const boxStyle = { background: '#fff', border: '1px solid #ccc', padding: '16px', marginBottom: '16px', borderRadius: '4px' };
  const cellStyle = { border: '1px solid #ccc', padding: '8px', textAlign: 'left' };

  // Load all workouts and the logged-in user's selected workouts
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError('');
      try {
        const [allRes, selectedRes] = await Promise.all([
          axios.get(`${API_URL}/api/workouts`),
          axios.get(`${API_URL}/api/user-workouts`, { params: { email: user?.email } })
        ]);
        setWorkouts(allRes.data);
        setSelectedWorkouts(selectedRes.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load workouts.');
      }
      setLoading(false);
    };

    if (user?.email) {
      loadData();
    }
  }, [user?.email]);

  const isSelected = (workoutId) => selectedWorkouts.some((item) => item._id === workoutId);

  // Immediately save selection change to MongoDB when checkbox is clicked
  const handleToggle = async (workoutId) => {
    setError('');
    try {
      const res = await axios.post(`${API_URL}/api/user-workouts/toggle`, {
        email: user.email,
        workoutId
      });
      setSelectedWorkouts(res.data.selected);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update workout selection.');
    }
  };

  return (
    <section>
      <div style={boxStyle}>
        <h2 style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '4px' }}>Select Workouts</h2>
        <p style={{ fontSize: '12px', color: '#555', marginBottom: '12px' }}>
          Check any workout to save it to your personal workout list immediately.
        </p>

        {error && <p style={{ color: 'red', marginBottom: '10px' }}>{error}</p>}
        {loading && <p>Loading workouts...</p>}
        {!loading && workouts.length === 0 && <p style={{ color: '#666' }}>No workouts available yet.</p>}

        {workouts.map((workout) => {
          const checked = isSelected(workout._id);
          return (
            <div
              key={workout._id}
              style={{
                border: '1px solid #ddd',
                padding: '10px',
                marginBottom: '8px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: checked ? '#f0fdf4' : '#fff'
              }}
            >
              <label style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => handleToggle(workout._id)}
                />
                <span>{workout.name}</span>
              </label>
              {checked && <span style={{ color: 'green', fontSize: '12px', fontWeight: 'bold' }}>Selected</span>}
            </div>
          );
        })}
      </div>

      <div style={boxStyle}>
        <h3 style={{ fontWeight: 'bold', marginBottom: '10px' }}>My Selected Workouts ({selectedWorkouts.length})</h3>

        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: '#f2f2f2' }}>
              <th style={cellStyle}>#</th>
              <th style={cellStyle}>Workout Name</th>
            </tr>
          </thead>
          <tbody>
            {selectedWorkouts.length === 0 && (
              <tr>
                <td colSpan="2" style={{ ...cellStyle, textAlign: 'center' }}>No workouts selected yet.</td>
              </tr>
            )}
            {selectedWorkouts.map((workout, index) => (
              <tr key={workout._id}>
                <td style={cellStyle}>{index + 1}</td>
                <td style={cellStyle}>{workout.name}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};

export default Workouts;
