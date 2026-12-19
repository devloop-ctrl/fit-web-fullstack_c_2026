import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getRecords, addRecord, deleteRecord } from '../features/FitnessSlice';

// Renders live BMI, calorie, and step calculators plus measurement history
const Calculators = () => {
  // _________
  // STATE & REDUX (Calculator inputs, user info, and saved records)
  // _________
  const dispatch = useDispatch();
  const user = useSelector((state) => state.user.user);
  const { records, isLoading, isSaving, isError, message } = useSelector((state) => state.fitness);

  const today = new Date().toISOString().split('T')[0];
  const [date, setDate] = useState(today);
  const [height, setHeight] = useState(175);
  const [weight, setWeight] = useState(70);
  const [age, setAge] = useState(26);
  const [gender, setGender] = useState('male');
  const [goal, setGoal] = useState('maintain');
  const [activity, setActivity] = useState('moderate');
  const [fatLossFocus, setFatLossFocus] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [duplicateError, setDuplicateError] = useState('');

  // _________
  // EFFECTS (Load this member's saved measurement records)
  // _________
  useEffect(() => {
    if (user?._id) {
      dispatch(getRecords(user._id));
    }
  }, [dispatch, user?._id]);

  // _________
  // LIVE CALCULATIONS (BMI, daily calories, and daily step target)
  // _________
  const h = Number(height);
  const w = Number(weight);
  const a = Number(age);

  // BMI formula: edit math here
  const bmi = h > 0 && w > 0 ? Number((w / ((h / 100) * (h / 100))).toFixed(1)) : 0;
  const bmiStatus =
    bmi === 0 ? '-' : bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal' : bmi < 30 ? 'Overweight' : 'Obese';

  const bmr = 10 * w + 6.25 * h - 5 * a + (gender === 'male' ? 5 : -161);
  const goalAdjustment = goal === 'lose' ? -400 : goal === 'gain' ? 350 : 0;
  const calories = h > 0 && w > 0 && a > 0 ? Math.round(bmr * 1.4) + goalAdjustment : 0;

  const baseSteps = activity === 'low' ? 7000 : activity === 'high' ? 13000 : 10000;
  const steps = baseSteps + (fatLossFocus ? 2000 : 0);

  // _________
  // HANDLERS (Save a new record or delete an existing record)
  // _________
  // Saves the current measurement inputs to the user's account
  const handleSave = async () => {
    setStatusMessage('');
    setDuplicateError('');

    // Prevent saving the exact same inputs on the same date
    const isDuplicate = records.some((r) => {
      const rDate = r.date ? new Date(r.date).toISOString().split('T')[0] : '';
      return (
        rDate === date &&
        Number(r.height) === h &&
        Number(r.weight) === w &&
        Number(r.age) === a &&
        r.gender === gender &&
        r.goal === goal &&
        r.activity === activity &&
        Boolean(r.fatLossFocus) === Boolean(fatLossFocus)
      );
    });
    if (isDuplicate) {
      setDuplicateError('Duplicate entry is not allowed: the same inputs already exist for this date.');
      return;
    }

    const result = await dispatch(
      addRecord({
        userId: user._id,
        date,
        height: h,
        weight: w,
        age: a,
        gender,
        goal,
        activity,
        fatLossFocus,
        bmi,
        calories,
        steps
      })
    );
    if (addRecord.fulfilled.match(result)) {
      setStatusMessage('Record saved successfully.');
    }
  };

  // Deletes a saved measurement record after confirmation
  const handleDelete = async (id) => {
    if (!window.confirm('Delete this record?')) return;
    setStatusMessage('');
    const result = await dispatch(deleteRecord(id));
    if (deleteRecord.fulfilled.match(result)) {
      setStatusMessage('Record deleted.');
    }
  };

  // _________
  // RENDER (Three calculators + Save bar + Measurement history table)
  // _________
  return (
    <section className="space-y-6">
      <div className="border-b border-slate-200 pb-3">
        <h2 className="text-xl font-bold text-slate-900">Personal Health &amp; Weight Management</h2>
        <p className="text-xs text-slate-500">Change the values and the results update automatically.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* [SECTION: BMI Calculator] */}
        <div className="flat-box p-5 space-y-3">
          <h3 className="font-bold text-sm text-slate-900">BMI Calculator</h3>

          <label htmlFor="calc-height" className="block text-xs text-slate-600">Height (cm)</label>
          <input
            id="calc-height"
            type="number"
            value={height}
            onChange={(e) => setHeight(e.target.value)}
            className="w-full px-3 py-1.5 text-sm flat-input"
          />

          <label htmlFor="calc-weight" className="block text-xs text-slate-600">Weight (kg)</label>
          <input
            id="calc-weight"
            type="number"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            className="w-full px-3 py-1.5 text-sm flat-input"
          />

          <div className="p-3 bg-slate-50 border border-slate-200 rounded text-xs space-y-1">
            <div className="flex justify-between"><span>Score:</span><b data-testid="bmi-value">{bmi}</b></div>
            <div className="flex justify-between"><span>Status:</span><b data-testid="bmi-status">{bmiStatus}</b></div>
          </div>
        </div>

        {/* [SECTION: Calorie Calculator] */}
        <div className="flat-box p-5 space-y-3">
          <h3 className="font-bold text-sm text-slate-900">Calorie Calculator</h3>

          <label htmlFor="calc-age" className="block text-xs text-slate-600">Age</label>
          <input
            id="calc-age"
            type="number"
            value={age}
            onChange={(e) => setAge(e.target.value)}
            className="w-full px-3 py-1.5 text-sm flat-input"
          />

          <span className="block text-xs text-slate-600">Gender</span>
          <div className="flex gap-4">
            <label className="flex items-center gap-1.5 text-xs text-slate-700">
              <input type="radio" name="gender" value="male" checked={gender === 'male'} onChange={(e) => setGender(e.target.value)} />
              Male
            </label>
            <label className="flex items-center gap-1.5 text-xs text-slate-700">
              <input type="radio" name="gender" value="female" checked={gender === 'female'} onChange={(e) => setGender(e.target.value)} />
              Female
            </label>
          </div>

          <label htmlFor="calc-goal" className="block text-xs text-slate-600">Goal</label>
          <select
            id="calc-goal"
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            className="w-full px-3 py-1.5 text-sm flat-input"
          >
            <option value="lose">Weight Loss (-400 kcal)</option>
            <option value="maintain">Maintenance</option>
            <option value="gain">Muscle Gain (+350 kcal)</option>
          </select>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded text-xs">
            <div className="flex justify-between"><span>Target:</span><b data-testid="calories-value">{calories} kcal</b></div>
          </div>
        </div>

        {/* [SECTION: Daily Step Target] */}
        <div className="flat-box p-5 space-y-3">
          <h3 className="font-bold text-sm text-slate-900">Daily Step Target</h3>

          <label htmlFor="calc-activity" className="block text-xs text-slate-600">Activity Level</label>
          <select
            id="calc-activity"
            value={activity}
            onChange={(e) => setActivity(e.target.value)}
            className="w-full px-3 py-1.5 text-sm flat-input"
          >
            <option value="low">Low Activity</option>
            <option value="moderate">Moderate Activity</option>
            <option value="high">High Activity</option>
          </select>

          <label className="flex items-center gap-2 text-xs text-slate-600">
            <input type="checkbox" checked={fatLossFocus} onChange={(e) => setFatLossFocus(e.target.checked)} />
            My focus is fat loss (+2000 steps)
          </label>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded text-xs">
            <div className="flex justify-between"><span>Target:</span><b data-testid="steps-value">{steps} steps</b></div>
          </div>
        </div>
      </div>

      {isError && message && (
        <div className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">{message}</div>
      )}
      {duplicateError && (
        <p className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">{duplicateError}</p>
      )}
      {statusMessage && (
        <p className="p-2.5 bg-emerald-50 border border-emerald-200 rounded text-xs text-emerald-800">{statusMessage}</p>
      )}

      {/* [SECTION: Save Record Bar] */}
      <div className="flat-box p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-slate-500">Save these results to your account ({user?.email}).</p>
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
          {/* [BUTTON: save-calculators] */}
          {/* Change color: edit Tailwind class */}
          {/* Disable button: edit disabled={} */}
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

      {/* [TABLE: Measurement History] */}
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
                    {/* [BUTTON: delete-calculators] */}
                    <button id={`delete-calculators-${record._id}`} data-testid="delete-calculators" onClick={() => handleDelete(record._id)} className="text-red-500 hover:text-red-700 cursor-pointer">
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

/*
  =============================================================================
  EDIT GUIDE & RELATED FILES FOR Calculators (/calculators)
  =============================================================================

  1) Modify "My Measurement History" table columns (lines 233 - 281):
     - Edit column headers in <thead> (lines 241 - 250).
     - Edit data cells in <tbody> inside records.map (lines 262 - 278) to match the header order.
     - Update colSpan="6" (lines 254 & 259) to match the new number of columns.

  2) Add an Edit button for saved records:
     - Backend is ready: PUT /api/records/:id in server/index.js (lines 353 - 382).
     - In client/src/features/FitnessSlice.js: add an updateRecord thunk calling PUT /api/records/:id and handle its pending/fulfilled/rejected cases in extraReducers.
     - In this file (Calculators.jsx):
       * Add state to track the record being edited: const [editingId, setEditingId] = useState(null);
       * Add an Edit button next to Delete (lines 271 - 276) that populates the inputs (date, height, weight, age, gender, goal, activity, fatLossFocus) and sets editingId = record._id.
       * In handleSave (line 57): if editingId is set, dispatch updateRecord and reset editingId; otherwise dispatch addRecord as usual.
       * Change the submit button label while editing and add a Cancel button to clear editingId.

  3) Connected pages & files:
     - client/src/App.jsx                  : Defines the /calculators route and Member-only guard.
     - client/src/components/Header.jsx    : Navigation link to /calculators.
     - client/src/components/Login.jsx     : Redirects members to /calculators after login.
     - client/src/features/FitnessSlice.js : Redux state (records) & API thunks (getRecords, addRecord, deleteRecord).
     - client/src/features/UserSlice.js    : Reads the logged-in user (user._id).
     - server/index.js                     : API routes for measurement records (/api/records).
     - server/models/Records.js            : MongoDB schema for the records collection.
     - client/src/components/admin/Records.jsx & Dashboard.jsx : Share the same records collection/state for admins.
*/
