// ============================================================
// Route: /admin/records
// Admin page: add measurement records and see every member's records (Create, Read).
// Admins cannot edit or delete records.
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getRecords, addRecord, resetRecordStatus } from '../../features/RecordSlice';
import { getUsers } from '../../features/UserSlice';
import { addToast } from '../../features/ToastSlice';
import ErrorBox from '../../components/ErrorBox';
import { showDate, today } from '../../utils/format';

// ------------------------------------------------------------
// 2. Constants
// ------------------------------------------------------------
const emptyForm = {
  userId: '',
  date: '',
  height: '',
  weight: '',
  age: '',
  gender: 'male',
  goal: 'maintain',
  activity: 'moderate',
  fatLossFocus: false
};
const inputClass = 'w-full px-3 py-1.5 text-xs flat-input';
const labelClass = 'block text-xs text-slate-600';

// ------------------------------------------------------------
// 3. AdminRecords component
// ------------------------------------------------------------
const AdminRecords = () => {
  // --- Data from Redux ---
  const dispatch = useDispatch();
  const { records, isLoading, isError, message } = useSelector((state) => state.record);
  const users = useSelector((state) => state.user.users);

  // Only members and trainers own measurement records
  const members = users.filter((u) => u.role !== 'Admin');

  // --- Page state ---
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);

  // --- Effects ---
  // READ: load all records, and the users for the member dropdown
  useEffect(() => {
    dispatch(getRecords());
    dispatch(getUsers());
  }, [dispatch]);

  // --- Functions ---

  // Update one field when the admin types (checkboxes give true/false)
  const handleChange = (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm({ ...form, [e.target.name]: value });
  };

  // "+ Add Record": open an empty form (date = today)
  const handleAdd = () => {
    dispatch(resetRecordStatus());
    setForm({ ...emptyForm, date: today() });
    setShowForm(true);
  };

  // "Save": CREATE (the server checks the inputs and calculates the results)
  const handleSave = async (e) => {
    e.preventDefault();
    const data = { ...form, height: Number(form.height), weight: Number(form.weight), age: Number(form.age) };
    const result = await dispatch(addRecord(data));

    if (addRecord.fulfilled.match(result)) {
      setShowForm(false);
      dispatch(addToast('Record added'));
    }
  };

  // --- Render ---
  return (
    <section className="space-y-4">
      {isError && !showForm && <ErrorBox message={message} />}

      {/* ---------------- READ: records table ---------------- */}
      <div className="flat-box overflow-hidden">
        <div className="p-3 border-b border-slate-200 flex justify-between items-center bg-slate-50">
          <span className="font-bold text-xs text-slate-800">Measurement Records ({records.length})</span>
          <button onClick={handleAdd} className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white text-xs flat-btn cursor-pointer">
            + Add Record
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-4 py-2">Member</th>
                <th className="px-4 py-2">Date</th>
                <th className="px-4 py-2">Height / Weight</th>
                <th className="px-4 py-2">BMI</th>
                <th className="px-4 py-2">Calories</th>
                <th className="px-4 py-2">Steps</th>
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
                  <td colSpan="6" className="px-4 py-6 text-center text-slate-400">No records found.</td>
                </tr>
              )}

              {records.map((record) => (
                <tr key={record._id}>
                  {/* userId was filled in by the server with the member's name and email */}
                  <td className="px-4 py-2 font-medium">
                    {record.userId?.name || record.userId?.username || 'Deleted user'}
                    <span className="block text-[10px] text-slate-400 font-mono">{record.userId?.email}</span>
                  </td>
                  <td className="px-4 py-2 text-slate-500">{showDate(record.date)}</td>
                  <td className="px-4 py-2">{record.height} cm / {record.weight} kg</td>
                  <td className="px-4 py-2 font-bold">{record.bmi}</td>
                  <td className="px-4 py-2">{record.calories} kcal</td>
                  <td className="px-4 py-2">{record.steps}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ---------------- CREATE form ---------------- */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="bg-white rounded-lg max-w-md w-full p-4 space-y-3 shadow-xl max-h-[90vh] overflow-y-auto">
            <h3 className="font-bold text-sm">Add Record</h3>
            {isError && <ErrorBox message={message} />}

            {/* Pick the member from a list */}
            <select name="userId" value={form.userId} onChange={handleChange} required className={inputClass}>
              <option value="">Select a member...</option>
              {members.map((u) => (
                <option key={u._id} value={u._id}>{u.userId} · {u.name || u.username} ({u.email})</option>
              ))}
            </select>

            {/* Date-picker (no future dates) */}
            <label className={labelClass}>
              Measurement date
              <input name="date" type="date" value={form.date} max={today()} onChange={handleChange} required className={`${inputClass} mt-1`} />
            </label>

            <div className="grid grid-cols-3 gap-2">
              <label className={labelClass}>
                Height (cm)
                <input name="height" type="number" step="any" value={form.height} onChange={handleChange} required className={`${inputClass} mt-1`} />
              </label>
              <label className={labelClass}>
                Weight (kg)
                <input name="weight" type="number" step="any" value={form.weight} onChange={handleChange} required className={`${inputClass} mt-1`} />
              </label>
              <label className={labelClass}>
                Age
                <input name="age" type="number" step="1" value={form.age} onChange={handleChange} required className={`${inputClass} mt-1`} />
              </label>
            </div>

            {/* Radio buttons */}
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span>Gender</span>
              {['male', 'female'].map((gender) => (
                <label key={gender} className="flex items-center gap-1.5 capitalize">
                  <input type="radio" name="gender" value={gender} checked={form.gender === gender} onChange={handleChange} />
                  {gender}
                </label>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <select name="goal" value={form.goal} onChange={handleChange} className={inputClass}>
                <option value="lose">Weight Loss</option>
                <option value="maintain">Maintenance</option>
                <option value="gain">Muscle Gain</option>
              </select>
              <select name="activity" value={form.activity} onChange={handleChange} className={inputClass}>
                <option value="low">Low Activity</option>
                <option value="moderate">Moderate Activity</option>
                <option value="high">High Activity</option>
              </select>
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-600">
              <input name="fatLossFocus" type="checkbox" checked={form.fatLossFocus} onChange={handleChange} />
              Fat-loss focus (+2000 steps)
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowForm(false)} className="px-3 py-1.5 border border-slate-200 text-xs cursor-pointer">Cancel</button>
              <button type="submit" disabled={isLoading} className="px-4 py-1.5 bg-slate-900 text-white text-xs cursor-pointer">Save</button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
};

export default AdminRecords;
