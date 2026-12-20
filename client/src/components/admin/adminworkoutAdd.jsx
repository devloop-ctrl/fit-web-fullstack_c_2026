import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { addWorkout, resetWorkoutStatus } from '../../features/WorkoutSlice';

// Admin page for adding a new workout (only Workout Name input + Add button)
const AdminWorkoutAdd = () => {
  const dispatch = useDispatch();
  const { isLoading, isSuccess, isError, message } = useSelector((state) => state.workout);

  const [title, setTitle] = useState('');
  const [localError, setLocalError] = useState('');

  const boxStyle = { background: '#fff', border: '1px solid #ccc', padding: '16px', maxWidth: '460px', margin: '16px auto', borderRadius: '4px' };
  const inputStyle = { border: '1px solid #999', padding: '6px 8px', width: '100%', marginTop: '4px', background: '#fff' };
  const btnStyle = { border: '1px solid #333', background: '#eee', color: '#111', padding: '6px 14px', cursor: 'pointer', borderRadius: '3px' };

  useEffect(() => {
    dispatch(resetWorkoutStatus());
  }, [dispatch]);

  const handleAdd = async (e) => {
    e.preventDefault();
    setLocalError('');
    dispatch(resetWorkoutStatus());

    if (!title.trim()) {
      setLocalError('Please enter a workout name.');
      return;
    }
    if (!/^[A-Za-z\s]+$/.test(title.trim())) {
      setLocalError('Workout name must contain letters only.');
      return;
    }

    const res = await dispatch(addWorkout(title.trim()));
    if (addWorkout.fulfilled.match(res)) {
      setTitle('');
    }
  };

  return (
    <section style={boxStyle}>
      <h2 style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '12px' }}>Add Workout</h2>

      {localError && <p style={{ color: 'red', marginBottom: '10px' }}>{localError}</p>}
      {isError && message && <p style={{ color: 'red', marginBottom: '10px' }}>{message}</p>}
      {isSuccess && message && <p style={{ color: 'green', marginBottom: '10px' }}>{message}</p>}

      <form onSubmit={handleAdd}>
        <div style={{ marginBottom: '12px' }}>
          <label htmlFor="workout-name">Workout Name</label>
          <input
            id="workout-name"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter workout name"
            style={inputStyle}
          />
        </div>

        <button type="submit" disabled={isLoading} style={btnStyle}>
          {isLoading ? 'Adding...' : 'Add'}
        </button>
      </form>
    </section>
  );
};

export default AdminWorkoutAdd;
