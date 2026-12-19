import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getRecords, addRecord, deleteRecord } from '../features/FitnessSlice';

// BMI, calorie, and step calculator with measurement history
const Calculators = () => {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.user.user);
  const { records, isLoading, isSaving, isError, message } = useSelector((state) => state.fitness);

  const today = new Date().toISOString().split('T')[0];
  const [date, setDate] = useState(today);
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const [goalDropdown, setGoalDropdown] = useState('maintain');
  const [calorieGoal, setCalorieGoal] = useState('lose');
  const [extraCalories, setExtraCalories] = useState(false);

  // Results stay hidden until the user clicks "Calculate BMI"
  const [result, setResult] = useState(null);
  const [calcError, setCalcError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  // Load this member's saved records from the server
  useEffect(() => {
    if (user?._id) {
      dispatch(getRecords(user._id));
    }
  }, [dispatch, user?._id]);

  // Calculate BMI, base calories, and steps using simple if / else if / else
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

    const bmi = Number((w / ((h / 100) * (h / 100))).toFixed(1));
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

  // Compute final calories from the base result, radio choice, and checkbox
  let finalCalories = null;
  if (result) {
    if (calorieGoal === 'lose') {
      finalCalories = result.baseCalories - 200;
    } else {
      finalCalories = result.baseCalories + (extraCalories ? 300 : 0);
    }
  }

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
        <p className="text-xs text-slate-500">Enter your height and weight, then click Calculate BMI to see your results.</p>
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

          <label htmlFor="calc-goal" className="block text-xs text-slate-600">Goal</label>
          <select
            id="calc-goal"
            value={goalDropdown}
            onChange={(e) => setGoalDropdown(e.target.value)}
            className="w-full px-3 py-1.5 text-sm flat-input"
          >
            <option value="maintain">Maintenance</option>
          </select>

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
              Your daily step goal is calculated automatically from your BMI result.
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
              {isLoading && records.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-4 py-6 text-center text-slate-400">Loading records...</td>
                </tr>
              )}
              {!isLoading && records.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-4 py-6 text-center text-slate-400">No saved records yet.</td>
                </tr>
              )}
              {records.map((record) => (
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
