// Simple classic HTML-like styles
const boxStyle = { background: '#fff', border: '1px solid #ccc', padding: '16px', marginBottom: '16px', borderRadius: '4px' };
const inputStyle = { border: '1px solid #999', padding: '6px 8px', width: '100%', marginTop: '4px', background: '#fff' };
const btnStyle = { border: '1px solid #333', background: '#eee', color: '#111', padding: '6px 14px', cursor: 'pointer', borderRadius: '3px' };
const cellStyle = { border: '1px solid #ccc', padding: '8px', textAlign: 'left' };
//-----------------------------------------
import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getRecords, addRecord, updateRecord, deleteRecord } from '../features/FitnessSlice';

// Measurement form & history (all BMI, calorie, and step calculations run on the server)
const Calculators = () => {
  const dispatch = useDispatch();

  const user = useSelector((state) => state.user.user);
  const { records, isLoading, isSaving, isError, message } = useSelector((state) => state.fitness);

  const today = new Date().toISOString().split('T')[0];

  // Form inputs
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const [goal, setGoal] = useState('lose');
  const [healthProblem, setHealthProblem] = useState(false);
  const [date, setDate] = useState(today);

  // Server result and editing state
  const [result, setResult] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');


  // Get user records by email
  useEffect(() => {
    if (user?.email) {
      dispatch(getRecords(user.email));
    }
  }, [dispatch, user?.email]);

  // Send inputs array to the server so the server calculates and saves/updates the record
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setStatus('');
    // h = hight and w = wight 
    const h = Number(height);
    const w = Number(weight);
    if (isNaN(h) || h < 50 || h > 250) {
      setError('Height must be between 50 and 250 cm.');
      return;
    }
    if (isNaN(w) || w < 20 || w > 300) {
      setError('Weight must be between 20 and 300 kg.');
      return;
    }

    const payload = {
      email: user.email,
      userId: user._id,
      date,
      height: h,
      weight: w,
      goal,
      healthProblem
    };

    // If editingId is set, update the existing record and reset edit mode (null); otherwise, save a new record
    if (editingId) {
      const res = await dispatch(updateRecord({ _id: editingId, ...payload }));
      if (updateRecord.fulfilled.match(res)) {
        const saved = res.payload.record;
        setResult({
          bmi: saved.bmi,
          advice: res.payload.advice,
          calories: saved.calories,
          steps: saved.steps
        });
        setStatus('Record updated successfully.');
        setEditingId(null);
      }
    } else {
      const res = await dispatch(addRecord(payload));
      if (addRecord.fulfilled.match(res)) {
        const saved = res.payload.record;
        setResult({
          bmi: saved.bmi,
          advice: res.payload.advice,
          calories: saved.calories,
          steps: saved.steps
        });
        setStatus('Record saved successfully.');
      }
    }
  };

  // Load a saved record into the form for editing
  const handleEdit = (record) => {
    setHeight(String(record.height));
    setWeight(String(record.weight));
    setGoal(record.goal === 'gain' ? 'gain' : 'lose');
    setHealthProblem(Boolean(record.healthProblem));
    setDate(record.date ? new Date(record.date).toISOString().split('T')[0] : today);
    setResult(null);
    setEditingId(record._id);
    setError('');
    setStatus('');
  };

  // Cancel editing
  const handleCancelEdit = () => {
    setEditingId(null);
    setHeight('');
    setWeight('');
    setGoal('lose');
    setHealthProblem(false);
    setDate(today);
    setError('');
    setStatus('');
  };

  // Delete record by MongoDB _id
  const handleDelete = async (id) => {
    if (!window.confirm('Delete this record?')) return;
    const res = await dispatch(deleteRecord({ id, email: user.email }));
    if (deleteRecord.fulfilled.match(res)) {
      setStatus('Record deleted.');
    }
  };

  return (
    <section>
      <div style={boxStyle}>
        <h2 style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '12px' }}>
          BMI Calculator + Calorie Calculator + Daily Step Target
        </h2>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '10px' }}>
            <label htmlFor="calc-height">Height (cm):</label>
            <input
              id="calc-height"
              type="number"
              value={height}
              onChange={(e) => setHeight(e.target.value)}
              placeholder="e.g. 175"
              style={inputStyle}
            />
          </div>

          <div style={{ marginBottom: '10px' }}>
            <label htmlFor="calc-weight">Weight (kg):</label>
            <input
              id="calc-weight"
              type="number"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              placeholder="e.g. 70"
              style={inputStyle}
            />
          </div>

          <div style={{ marginBottom: '10px' }}>
            <label htmlFor="calc-date">Measurement Date:</label>
            <input
              id="calc-date"
              type="date"
              value={date}
              max={today}
              onChange={(e) => setDate(e.target.value)}
              style={inputStyle}
            />
          </div>

          <div style={{ marginBottom: '10px' }}>
            <p style={{ marginBottom: '4px' }}>Select your goal:</p>
            <label style={{ marginRight: '16px' }}>
              <input
                type="radio"
                name="goal"
                value="lose"
                checked={goal === 'lose'}
                onChange={(e) => setGoal(e.target.value)}
              />
              {' '}Lose Weight
            </label>
            <label>
              <input
                type="radio"
                name="goal"
                value="gain"
                checked={goal === 'gain'}
                onChange={(e) => setGoal(e.target.value)}
              />
              {' '}Gain Weight
            </label>
          </div>

          <div style={{ marginBottom: '12px' }}>
            <label>
              <input
                type="checkbox"
                checked={healthProblem}
                onChange={(e) => setHealthProblem(e.target.checked)}
              />
              {' '}Do you have a health problem? (Reduce 200 steps)
            </label>
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="submit" disabled={isSaving} style={btnStyle}>
              {isSaving ? 'Saving...' : editingId ? 'Update Record' : 'Calculate My BMI'}
            </button>
            {editingId && (
              <button type="button" onClick={handleCancelEdit} style={btnStyle}>
                Cancel
              </button>
            )}
          </div>
        </form>

        {error && <p style={{ color: 'red', marginTop: '10px' }}>{error}</p>}
        {isError && <p style={{ color: 'red', marginTop: '10px' }}>{message}</p>}
        {status && <p style={{ color: 'green', marginTop: '10px' }}>{status}</p>}
      </div>

      {result && (
        <div style={boxStyle}>
          <h3 style={{ fontWeight: 'bold', marginBottom: '8px' }}>Your Results</h3>
          <p>BMI: {result.bmi}</p>
          <p>Advice: {result.advice}</p>
          <p>Calories: {result.calories} kcal</p>
          <p>Daily Steps: {result.steps} steps</p>
        </div>
      )}

      <div style={boxStyle}>
        <h3 style={{ fontWeight: 'bold', marginBottom: '10px' }}>My Measurement History</h3>

        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: '#f2f2f2' }}>
              <th style={cellStyle}>Date</th>
              <th style={cellStyle}>Height</th>
              <th style={cellStyle}>Weight</th>
              <th style={cellStyle}>BMI</th>
              <th style={cellStyle}>Calories</th>
              <th style={cellStyle}>Steps</th>
              <th style={cellStyle}>Actions</th>
            </tr>
          </thead>

          <tbody>
            {isLoading && records.length === 0 && (
              <tr>
                <td colSpan="7" style={{ ...cellStyle, textAlign: 'center' }}>Loading records...</td>
              </tr>
            )}

            {records.map((record) => (
              <tr key={record._id}>
                <td style={cellStyle}>{new Date(record.date).toLocaleDateString()}</td>
                <td style={cellStyle}>{record.height}</td>
                <td style={cellStyle}>{record.weight}</td>
                <td style={cellStyle}>{record.bmi}</td>
                <td style={cellStyle}>{record.calories}</td>
                <td style={cellStyle}>{record.steps}</td>
                <td style={cellStyle}>
                  <button type="button" onClick={() => handleEdit(record)} style={{ ...btnStyle, marginRight: '6px' }}>
                    Edit
                  </button>
                  <button type="button" onClick={() => handleDelete(record._id)} style={btnStyle}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}

            {!isLoading && records.length === 0 && (
              <tr>
                <td colSpan="7" style={{ ...cellStyle, textAlign: 'center' }}>No saved records yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};

export default Calculators;
