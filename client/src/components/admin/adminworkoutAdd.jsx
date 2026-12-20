import { useState } from 'react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3002';

// Admin page for adding a new workout (only Workout Name input + Add button)
const AdminWorkoutAdd = () => {
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const boxStyle = { background: '#fff', border: '1px solid #ccc', padding: '16px', maxWidth: '460px', margin: '16px auto', borderRadius: '4px' };
  const inputStyle = { border: '1px solid #999', padding: '6px 8px', width: '100%', marginTop: '4px', background: '#fff' };
  const btnStyle = { border: '1px solid #333', background: '#eee', color: '#111', padding: '6px 14px', cursor: 'pointer', borderRadius: '3px' };

  const handleAdd = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');

    if (!name.trim()) {
      setError('Please enter a workout name.');
      return;
    }

    try {
      await axios.post(`${API_URL}/api/workouts`, { name: name.trim() });
      setName('');
      setMessage('Workout added successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add workout.');
    }
  };

  return (
    <section style={boxStyle}>
      <h2 style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '12px' }}>Add Workout</h2>

      {error && <p style={{ color: 'red', marginBottom: '10px' }}>{error}</p>}
      {message && <p style={{ color: 'green', marginBottom: '10px' }}>{message}</p>}

      <form onSubmit={handleAdd}>
        <div style={{ marginBottom: '12px' }}>
          <label htmlFor="workout-name">Workout Name</label>
          <input
            id="workout-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter workout name"
            style={inputStyle}
          />
        </div>

        <button type="submit" style={btnStyle}>Add</button>
      </form>
    </section>
  );
};

export default AdminWorkoutAdd;
