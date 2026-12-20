import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getWorkouts, deleteWorkout, resetWorkoutStatus } from '../../features/WorkoutSlice';

// Admin page for viewing and deleting workouts
const AdminWorkoutDelete = () => {
  const dispatch = useDispatch();
  const { workouts, isLoading, isSuccess, isError, message } = useSelector((state) => state.workout);

  const boxStyle = { background: '#fff', border: '1px solid #ccc', padding: '16px', marginBottom: '16px', borderRadius: '4px' };
  const btnStyle = { border: '1px solid #333', background: '#eee', color: '#111', padding: '5px 12px', cursor: 'pointer', borderRadius: '3px', fontSize: '12px' };
  const cellStyle = { border: '1px solid #ccc', padding: '8px', textAlign: 'left' };

  useEffect(() => {
    dispatch(resetWorkoutStatus());
    dispatch(getWorkouts());
  }, [dispatch]);

  const handleDelete = (id) => {
    if (!window.confirm('Delete this workout?')) return;
    dispatch(deleteWorkout(id));
  };

  return (
    <section style={boxStyle}>
      <h2 style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '12px' }}>Delete Workouts ({workouts.length})</h2>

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
              <td style={cellStyle}>{workout.title}</td>
              <td style={cellStyle}>
                <button type="button" onClick={() => handleDelete(workout._id)} style={btnStyle}>
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
};

export default AdminWorkoutDelete;
