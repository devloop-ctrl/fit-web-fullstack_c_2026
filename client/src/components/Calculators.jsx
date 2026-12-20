import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getRecords, addRecord, updateRecord, deleteRecord } from '../features/FitnessSlice';

// BMI, calorie, and step calculator with insert, show, and delete operations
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

  // Calculated results stay hidden until "Calculate BMI" is clicked
  const [editingId, setEditingId] = useState(null);
  const [result, setResult] = useState(null);
  const [calcError, setCalcError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  // Load only the logged-in user's records by email
  useEffect(() => {
    if (user?.email) {
      dispatch(getRecords(user.email));
    }
  }, [dispatch, user?.email]);

  // Client-side BMI calculation: BMI = Weight / (Height in meters * Height in meters)
  const handleCalculate = () => {
    setCalcError('');
    setStatusMessage('');

    const h = Number(height);
    const w = Number(weight);
    if (!(h > 0) || !(w > 0)) {
      setCalcError('Please enter a valid positive height and weight.');
      setResult(null);
      return;
    }

    const heightMeters = h / 100;
    const bmi = Number((w / (heightMeters * heightMeters)).toFixed(1));
    let advice;
    let baseCalories;
    let steps;

    if (bmi > 20) {
      advice = 'You need to lose weight.';
      baseCalories = 1900;
      steps = 1000;
    } else if (bmi < 20) {
      advice = 'You are healthy and lean.';
      baseCalories = 2500;
      steps = 500;
    } else {
      advice = 'You are average.';
      baseCalories = 2100;
      steps = 600;
    }

    setResult({ bmi, advice, baseCalories, steps });
  };

  // Final calories based on radio selection and optional checkbox
  let finalCalories = null;
  if (result) {
    if (calorieGoal === 'lose') {
      finalCalories = result.baseCalories - 200;
    } else {
      finalCalories = result.baseCalories + (extraCalories ? 300 : 0);
    }
  }

  // Load a saved record into the inputs so the user can update it
  const handleEdit = (record) => {
    setCalcError('');
    setStatusMessage('');
    setEditingId(record._id);
    setDate(record.date ? new Date(record.date).toISOString().split('T')[0] : today);
    setHeight(String(record.height));
    setWeight(String(record.weight));
    setCalorieGoal(record.goal === 'gain' ? 'gain' : 'lose');
    setExtraCalories(Boolean(record.fatLossFocus));

    const heightMeters = Number(record.height) / 100;
    const bmi = Number((Number(record.weight) / (heightMeters * heightMeters)).toFixed(1));
    let advice = 'You are average.';
    let baseCalories = 2100;
    let steps = 600;
    if (bmi > 20) {
      advice = 'You need to lose weight.';
      baseCalories = 1900;
      steps = 1000;
    } else if (bmi < 20) {
      advice = 'You are healthy and lean.';
      baseCalories = 2500;
      steps = 500;
    }
    setResult({ bmi, advice, baseCalories, steps });
  };

  // Cancel editing and clear the edit state
  const handleCancelEdit = () => {
    setEditingId(null);
    setCalcError('');
    setStatusMessage('');
  };

  // Insert a new record or update the selected record in MongoDB
  const handleSave = async () => {
    setStatusMessage('');
    setCalcError('');

    if (!result) {
      setCalcError('Please click Calculate BMI first.');
      return;
    }

    const payload = {
      email: user.email,
      userId: user._id,
      date,
      height: Number(height),
      weight: Number(weight),
      goal: calorieGoal,
      fatLossFocus: calorieGoal === 'gain' ? extraCalories : false,
      bmi: result.bmi,
      calories: finalCalories,
      steps: result.steps
    };

    if (editingId) {
      const res = await dispatch(updateRecord({ _id: editingId, ...payload }));
      if (updateRecord.fulfilled.match(res)) {
        setEditingId(null);
        setStatusMessage('Record updated successfully.');
      }
      return;
    }

    const res = await dispatch(addRecord(payload));
    if (addRecord.fulfilled.match(res)) {
      setStatusMessage('Record saved successfully.');
    }
  };

  // Delete a record from MongoDB using its actual _id
  const handleDelete = async (id) => {
    if (!window.confirm('Delete this record?')) return;
    setStatusMessage('');
    const res = await dispatch(deleteRecord({ id, email: user.email }));
    if (deleteRecord.fulfilled.match(res)) {
      setStatusMessage('Record deleted.');
    }
  };

  return (
    <section className="space-y-6">
      <div className="border-b border-slate-200 pb-3">
        <h2 className="text-xl font-bold text-slate-900">Personal Health & Weight Management</h2>
        <p className="text-xs text-slate-500">Enter your height and weight, then click Calculate BMI.</p>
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
            onClick={handleCalculate}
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
                onChange={(e) => {
                  setCalorieGoal(e.target.value);
                  setExtraCalories(false);
                }}
              />
              Lose Weight
            </label>
            <label className="flex items-center gap-1.5 text-xs text-slate-700">
              <input
                type="radio"
                name="calorieGoal"
                value="gain"
                checked={calorieGoal === 'gain'}
                onChange={(e) => setCalorieGoal(e.target.value)}
              />
              Gain Weight
            </label>
          </div>

          <label className={`flex items-center gap-2 text-xs ${calorieGoal === 'gain' ? 'text-slate-700' : 'text-slate-400'}`}>
            <input
              type="checkbox"
              checked={extraCalories}
              disabled={calorieGoal !== 'gain'}
              onChange={(e) => setExtraCalories(e.target.checked)}
            />
            Add extra calories (+300 kcal)
          </label>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded text-xs space-y-1">
            <div className="flex justify-between">
              <span>Saved Target:</span>
              <b data-testid="calories-value">{finalCalories !== null ? `${finalCalories} kcal` : '-'}</b>
            </div>
            {result && calorieGoal === 'lose' && (
              <p className="text-slate-600">Additional calorie adjustment calculated (-200 kcal).</p>
            )}
          </div>
        </div>

        {/* Daily Step Target card */}
        <div className="flat-box p-5 space-y-3 flex flex-col justify-between">
          <div className="space-y-2">
            <h3 className="font-bold text-sm text-slate-900">Daily Step Target</h3>
            <p className="text-xs text-slate-500">
              Your daily step goal is calculated from your BMI result.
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
          {editingId && (
            <button
              id="cancel-edit-calculators"
              type="button"
              onClick={handleCancelEdit}
              className="px-3 py-1.5 border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-medium flat-btn cursor-pointer"
            >
              Cancel
            </button>
          )}
          <button
            id="save-calculators"
            data-testid="save-calculators"
            onClick={handleSave}
            disabled={isSaving}
            className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium flat-btn cursor-pointer"
          >
            {isSaving ? 'Saving...' : editingId ? 'Update Record' : 'Save Record'}
          </button>
        </div>
      </div>

      {/* Measurement history table: Date | Height | Weight | BMI | Calories | Steps | Delete */}
      <div className="flat-box overflow-hidden">
        <div className="p-3 bg-slate-50 border-b border-slate-200 font-bold text-xs text-slate-800">
          My Measurement History
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-4 py-2">Date</th>
                <th className="px-4 py-2">Height</th>
                <th className="px-4 py-2">Weight</th>
                <th className="px-4 py-2">BMI</th>
                <th className="px-4 py-2">Calories</th>
                <th className="px-4 py-2">Steps</th>
                <th className="px-4 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && records.length === 0 && (
                <tr>
                  <td colSpan="7" className="px-4 py-6 text-center text-slate-400">Loading records...</td>
                </tr>
              )}
              {!isLoading && records.length === 0 && (
                <tr>
                  <td colSpan="7" className="px-4 py-6 text-center text-slate-400">No saved records yet.</td>
                </tr>
              )}
              {records.map((record) => (
                <tr key={record._id}>
                  <td className="px-4 py-2 text-slate-500">
                    {record.date ? new Date(record.date).toLocaleDateString() : '-'}
                  </td>
                  <td className="px-4 py-2">{record.height} cm</td>
                  <td className="px-4 py-2">{record.weight} kg</td>
                  <td className="px-4 py-2 font-bold">{record.bmi}</td>
                  <td className="px-4 py-2">{record.calories} kcal</td>
                  <td className="px-4 py-2">{record.steps}</td>
                  <td className="px-4 py-2 text-right space-x-3">
                    <button
                      id={`edit-calculators-${record._id}`}
                      type="button"
                      onClick={() => handleEdit(record)}
                      className="text-slate-700 hover:text-black cursor-pointer"
                    >
                      Edit
                    </button>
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
