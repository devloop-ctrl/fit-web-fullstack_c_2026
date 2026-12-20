import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getWorkouts, updateWorkout, resetWorkoutStatus } from '../../features/WorkoutSlice';

// Admin page for viewing and editing workout titles directly inline
const AdminWorkoutUpdate = () => {
  const dispatch = useDispatch();
  const { workouts, isLoading, isSuccess, isError, message } = useSelector((state) => state.workout);

  const [titles, setTitles] = useState({});
  const [localError, setLocalError] = useState('');

  const boxStyle = { background: '#fff', border: '1px solid #ccc', padding: '16px', marginBottom: '16px', borderRadius: '4px' };
  const inputStyle = { border: '1px solid #999', padding: '5px 8px', width: '100%', background: '#fff' };
  const btnStyle = { border: '1px solid #333', background: '#eee', color: '#111', padding: '5px 12px', cursor: 'pointer', borderRadius: '3px', fontSize: '12px' };
  const cellStyle = { border: '1px solid #ccc', padding: '8px', textAlign: 'left' };

  useEffect(() => {
    dispatch(resetWorkoutStatus());
    dispatch(getWorkouts());
  }, [dispatch]);

  const handleSave = (workout) => {
    setLocalError('');
    const currentValue = titles[workout._id] !== undefined ? titles[workout._id] : workout.title;
    const updatedTitle = String(currentValue).trim();

    if (!updatedTitle) {
      setLocalError('Workout name cannot be empty.');
      return;
    }

    dispatch(updateWorkout({ id: workout._id, title: updatedTitle }));
  };

  return (
    <section style={boxStyle}>
      <h2 style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '12px' }}>Update Workouts ({workouts.length})</h2>

      {localError && <p style={{ color: 'red', marginBottom: '10px' }}>{localError}</p>}
      {isError && message && <p style={{ color: 'red', marginBottom: '10px' }}>{message}</p>}
      {isSuccess && message && <p style={{ color: 'green', marginBottom: '10px' }}>{message}</p>}

      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
        <thead>
          <tr style={{ background: '#f2f2f2' }}>
            <th style={cellStyle}>Workout Name</th>
            <th style={cellStyle}>Action</th>
          </tr>
        </thead>
        <tbody>
          {isLoading && workouts.length === 0 && (
            <tr><td colSpan="2" style={{ ...cellStyle, textAlign: 'center' }}>Loading workouts...</td></tr>
          )}
          {!isLoading && workouts.length === 0 && (
            <tr><td colSpan="2" style={{ ...cellStyle, textAlign: 'center' }}>No workouts found.</td></tr>
          )}
          {workouts.map((workout) => (
            <tr key={workout._id}>
              <td style={cellStyle}>
                <input
                  type="text"
                  value={titles[workout._id] !== undefined ? titles[workout._id] : workout.title}
                  onChange={(e) => setTitles({ ...titles, [workout._id]: e.target.value })}
                  style={inputStyle}
                />
              </td>
              <td style={cellStyle}>
                <button type="button" onClick={() => handleSave(workout)} style={btnStyle}>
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
