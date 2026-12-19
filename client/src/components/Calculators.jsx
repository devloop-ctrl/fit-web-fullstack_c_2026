import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import axios from 'axios';
import { getRecords, addRecord, deleteRecord } from '../features/FitnessSlice';

const API = import.meta.env.VITE_API_URL || 'http://localhost:3002';

// BMI, calorie, and step calculator (all math runs on the server in server/index.js)
const Calculators = () => {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.user.user);
  const { records, isLoading, isSaving, isError, message } = useSelector((state) => state.fitness);

  const today = new Date().toISOString().split('T')[0];
  const [date, setDate] = useState(today);
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const [calorieGoal, setCalorieGoal] = useState('lose');
  const [extraCalories, setExtraCalories] = useState(false);

  // Results come from the server and stay hidden until "Calculate BMI" is clicked
  const [result, setResult] = useState(null);
  const [calcError, setCalcError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  // Load all records and filter this member's records on the client
  useEffect(() => {
    if (user?._id) {
      dispatch(getRecords());
    }
  }, [dispatch, user?._id]);

  const myRecords = records.filter((r) => (r.userId?._id || r.userId) === user?._id);

  // Ask the server to calculate BMI, calories, and steps
  const calculateOnServer = async (nextGoal = calorieGoal, nextExtra = extraCalories) => {
    setCalcError('');
    setStatusMessage('');
    try {
      const res = await axios.post(`${API}/api/records/calculate`, {
        height: Number(height),
        weight: Number(weight),
        goal: nextGoal,
        fatLossFocus: nextGoal === 'gain' ? nextExtra : false
      });
      setResult(res.data);
    } catch (err) {
      setResult(null);
      setCalcError(err.response?.data?.message || 'Could not calculate results.');
    }
  };

  // Update radio choice and recalculate on the server if already calculated
  const handleGoalChange = (nextGoal) => {
    const nextExtra = nextGoal === 'gain' ? extraCalories : false;
    setCalorieGoal(nextGoal);
    setExtraCalories(nextExtra);
    if (result) calculateOnServer(nextGoal, nextExtra);
  };

  // Update extra calories checkbox and recalculate on the server if already calculated
  const handleExtraChange = (checked) => {
    setExtraCalories(checked);
    if (result) calculateOnServer(calorieGoal, checked);
  };

  // Save measurement and date to the server
  const handleSave = async () => {
    setStatusMessage('');
    setCalcError('');

    if (!result) {
      setCalcError('Please click Calculate BMI first.');
      return;
    }

    const res = await dispatch(
      addRecord({
        userId: user._id,
        date,
        height: Number(height),
        weight: Number(weight),
        goal: calorieGoal,
        fatLossFocus: calorieGoal === 'gain' ? extraCalories : false
      })
    );
    if (addRecord.fulfilled.match(res)) {
      setStatusMessage('Record saved successfully.');
    }
  };

  // Delete a saved measurement record after confirmation
  const handleDelete = async (id) => {
    if (!window.confirm('Delete this record?')) return;
    setStatusMessage('');
    const res = await dispatch(deleteRecord(id));
    if (deleteRecord.fulfilled.match(res)) {
      setStatusMessage('Record deleted.');
    }
  };

  return (
    <section className="space-y-6">
      <div className="border-b border-slate-200 pb-3">
        <h2 className="text-xl font-bold text-slate-900">Personal Health & Weight Management</h2>
        <p className="text-xs text-slate-500">Enter your height and weight, then click Calculate BMI to calculate results on the server.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* BMI Calculator card */}
        <div className="flat-box p-5 space-y-3">
          <h3 className="font-bold text-sm text-slate-900">BMI Calculator</h3>

          <label htmlFor="calc-height" className="block text-xs text-slate-600">Height (cm)</label>
          <input
            id="calc-height"
            type="number"
            value={height}
            onChange={(e) => setHeight(e.target.value)}
            placeholder="e.g. 175"
            className="w-full px-3 py-1.5 text-sm flat-input"
          />

          <label htmlFor="calc-weight" className="block text-xs text-slate-600">Weight (kg)</label>
          <input
            id="calc-weight"
            type="number"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            placeholder="e.g. 70"
            className="w-full px-3 py-1.5 text-sm flat-input"
          />

          <button
            id="calculate-bmi"
            type="button"
            onClick={() => calculateOnServer()}
            className="w-full py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium flat-btn cursor-pointer"
          >
            Calculate BMI
          </button>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded text-xs space-y-1">
            <div className="flex justify-between">
              <span>Score:</span>
              <b data-testid="bmi-value">{result ? result.bmi : '-'}</b>
            </div>
            {result && <p className="text-slate-700 font-medium">{result.advice}</p>}
          </div>
        </div>

        {/* Calorie Calculator card */}
        <div className="flat-box p-5 space-y-3">
          <h3 className="font-bold text-sm text-slate-900">Calorie Calculator</h3>

          <span className="block text-xs text-slate-600">Weight Plan</span>
          <div className="flex gap-4">
            <label className="flex items-center gap-1.5 text-xs text-slate-700">
              <input
                type="radio"
                name="calorieGoal"
                value="lose"
                checked={calorieGoal === 'lose'}
                onChange={(e) => handleGoalChange(e.target.value)}
              />
              Lose Weight
            </label>
            <label className="flex items-center gap-1.5 text-xs text-slate-700">
              <input
                type="radio"
                name="calorieGoal"
                value="gain"
                checked={calorieGoal === 'gain'}
                onChange={(e) => handleGoalChange(e.target.value)}
              />
              Gain Weight
            </label>
          </div>

          <label className={`flex items-center gap-2 text-xs ${calorieGoal === 'gain' ? 'text-slate-700' : 'text-slate-400'}`}>
            <input
              type="checkbox"
              checked={extraCalories}
              disabled={calorieGoal !== 'gain'}
              onChange={(e) => handleExtraChange(e.target.checked)}
            />
            Add extra calories (+300 kcal)
          </label>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded text-xs space-y-1">
            <div className="flex justify-between">
              <span>Saved Target:</span>
              <b data-testid="calories-value">{result ? `${result.calories} kcal` : '-'}</b>
            </div>
            {result && result.calorieNote && (
              <p className="text-slate-600">{result.calorieNote}</p>
            )}
          </div>
        </div>

        {/* Daily Step Target card */}
        <div className="flat-box p-5 space-y-3 flex flex-col justify-between">
          <div className="space-y-2">
            <h3 className="font-bold text-sm text-slate-900">Daily Step Target</h3>
            <p className="text-xs text-slate-500">
              Your daily step goal is calculated automatically on the server from your BMI result.
            </p>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded text-xs">
            <div className="flex justify-between">
              <span>Saved Target:</span>
              <b data-testid="steps-value">{result ? `${result.steps} steps` : '-'}</b>
            </div>
          </div>
        </div>
      </div>

      {isError && message && (
        <div className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">{message}</div>
      )}
      {calcError && (
        <p className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">{calcError}</p>
      )}
      {statusMessage && (
        <p className="p-2.5 bg-emerald-50 border border-emerald-200 rounded text-xs text-emerald-800">{statusMessage}</p>
      )}

      {/* Save record bar */}
      <div className="flat-box p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-slate-500">Save these measurements to your account ({user?.email}).</p>
        <div className="flex items-center gap-2">
          <label className="text-xs text-slate-600 flex items-center gap-2">
            Measurement date
            <input
              type="date"
              value={date}
              max={today}
              onChange={(e) => setDate(e.target.value)}
              className="px-2 py-1 text-xs flat-input"
            />
          </label>
          <button
            id="save-calculators"
            data-testid="save-calculators"
            onClick={handleSave}
            disabled={isSaving}
            className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium flat-btn cursor-pointer"
          >
            {isSaving ? 'Saving...' : 'Save Record'}
          </button>
        </div>
      </div>

      {/* Measurement history table */}
      <div className="flat-box overflow-hidden">
        <div className="p-3 bg-slate-50 border-b border-slate-200 font-bold text-xs text-slate-800">
          My Measurement History
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-4 py-2">Date</th>
                <th className="px-4 py-2">Height / Weight</th>
                <th className="px-4 py-2">BMI</th>
                <th className="px-4 py-2">Calories</th>
                <th className="px-4 py-2">Steps</th>
                <th className="px-4 py-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && myRecords.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-4 py-6 text-center text-slate-400">Loading records...</td>
                </tr>
              )}
              {!isLoading && myRecords.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-4 py-6 text-center text-slate-400">No saved records yet.</td>
                </tr>
              )}
              {myRecords.map((record) => (
                <tr key={record._id}>
                  <td className="px-4 py-2 text-slate-500">
                    {record.date ? new Date(record.date).toLocaleDateString() : '-'}
                  </td>
                  <td className="px-4 py-2">{record.height} cm / {record.weight} kg</td>
                  <td className="px-4 py-2 font-bold">{record.bmi}</td>
                  <td className="px-4 py-2">{record.calories} kcal</td>
                  <td className="px-4 py-2">{record.steps}</td>
                  <td className="px-4 py-2 text-right">
                    <button
                      id={`delete-calculators-${record._id}`}
                      data-testid="delete-calculators"
                      onClick={() => handleDelete(record._id)}
                      className="text-red-500 hover:text-red-700 cursor-pointer"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};

export default Calculators;
