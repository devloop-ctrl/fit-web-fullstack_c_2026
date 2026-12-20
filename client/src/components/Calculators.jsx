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

    const h = Number(height);
    const w = Number(weight);
    if (h <= 0 || w <= 0) {
      setError('Please enter valid height and weight.');
      return;
    }

    // Pack all calculation inputs in one array for the server to unpack
    const inputs = [h, w, goal, healthProblem];

    const payload = {
      email: user.email,
      userId: user._id,
      date,
      inputs
    };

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
    setHealthProblem(Boolean(record.fatLossFocus));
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
      <div className="section">
        <h2 className="section-title">BMI Calculator + Calorie Calculator + Daily Step Target</h2>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="calc-height" className="label">Height (cm):</label>
            <input
              id="calc-height"
              type="number"
              value={height}
              onChange={(e) => setHeight(e.target.value)}
              placeholder="e.g. 175"
              className="input"
            />
          </div>

          <div className="form-group">
            <label htmlFor="calc-weight" className="label">Weight (kg):</label>
            <input
              id="calc-weight"
              type="number"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              placeholder="e.g. 70"
              className="input"
            />
          </div>

          <div className="form-group">
            <label htmlFor="calc-date" className="label">Measurement Date:</label>
            <input
              id="calc-date"
              type="date"
              value={date}
              max={today}
              onChange={(e) => setDate(e.target.value)}
              className="input"
            />
          </div>

          <div className="form-group">
            <p className="label">Select your goal:</p>
            <div className="row">
              <label className="radio-label">
                <input
                  type="radio"
                  name="goal"
                  value="lose"
                  checked={goal === 'lose'}
                  onChange={(e) => setGoal(e.target.value)}
                />
                Lose Weight
              </label>
              <label className="radio-label">
                <input
                  type="radio"
                  name="goal"
                  value="gain"
                  checked={goal === 'gain'}
                  onChange={(e) => setGoal(e.target.value)}
                />
                Gain Weight
              </label>
            </div>
          </div>

          <div className="form-group">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={healthProblem}
                onChange={(e) => setHealthProblem(e.target.checked)}
              />
              Do you have a health problem? (Reduce 200 steps)
            </label>
          </div>

          <div className="form-actions">
            <button type="submit" disabled={isSaving} className="btn btn-primary">
              {isSaving ? 'Saving...' : editingId ? 'Update Record' : 'Calculate My BMI'}
            </button>
            {editingId && (
              <button type="button" onClick={handleCancelEdit} className="btn btn-cancel">
                Cancel
              </button>
            )}
          </div>
        </form>

        {error && <p className="error-msg mt-sm">{error}</p>}
        {isError && <p className="error-msg mt-sm">{message}</p>}
        {status && <p className="success-msg mt-sm">{status}</p>}
      </div>

      {result && (
        <div className="section">
          <h3 className="section-title">Your Results</h3>
          <p>BMI: <b>{result.bmi}</b></p>
          <p>Advice: {result.advice}</p>
          <p>Calories: <b>{result.calories} kcal</b></p>
          <p>Daily Steps: <b>{result.steps} steps</b></p>
        </div>
      )}

      <div className="section">
        <h3 className="section-title">My Measurement History</h3>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Height</th>
                <th>Weight</th>
                <th>BMI</th>
                <th>Calories</th>
                <th>Steps</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {isLoading && records.length === 0 && (
                <tr>
                  <td colSpan="7" className="text-center">Loading records...</td>
                </tr>
              )}

              {records.map((record) => (
                <tr key={record._id}>
                  <td>{new Date(record.date).toLocaleDateString()}</td>
                  <td>{record.height}</td>
                  <td>{record.weight}</td>
                  <td>{record.bmi}</td>
                  <td>{record.calories}</td>
                  <td>{record.steps}</td>
                  <td className="nowrap">
                    <div className="row">
                      <button type="button" onClick={() => handleEdit(record)} className="btn btn-sm btn-edit">
                        Edit
                      </button>
                      <button type="button" onClick={() => handleDelete(record._id)} className="btn btn-sm btn-delete">
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {!isLoading && records.length === 0 && (
                <tr>
                  <td colSpan="7" className="text-center">No saved records yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};

export default Calculators;
