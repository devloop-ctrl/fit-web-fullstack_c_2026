// ============================================================
// Route: /admin/records
// Admin page: Create and Read measurement records of all members (no edit or delete yet)
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getRecords, addRecord, resetRecordStatus } from '../features/RecordSlice';
import { getUsers } from '../features/UserSlice';
import { addToast } from '../features/ToastSlice';
import ErrorBox from '../components/ErrorBox';

// ------------------------------------------------------------
// 2. Constants
// ------------------------------------------------------------
const emptyForm = { userId: '', height: '', weight: '', calories: '', steps: '' };
const inputClass = 'w-full px-3 py-1.5 text-xs flat-input';

// ------------------------------------------------------------
// 3. RecordsAdmin component
// ------------------------------------------------------------
const RecordsAdmin = () => {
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

  // Update one field when the admin types
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // "+ Add Record": open an empty form
  const handleAdd = () => {
    dispatch(resetRecordStatus());
    setForm(emptyForm);
    setShowForm(true);
  };

  // "Save": CREATE (the server calculates the BMI)
  const handleSave = async (e) => {
    e.preventDefault();
    const result = await dispatch(addRecord(form));
    if (addRecord.fulfilled.match(result)) {
      setShowForm(false);
      dispatch(addToast('Record saved'));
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
                <th className="px-4 py-2">Height / Weight</th>
                <th className="px-4 py-2">BMI</th>
                <th className="px-4 py-2">Calories</th>
                <th className="px-4 py-2">Steps</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && records.length === 0 && (
                <tr>
                  <td colSpan="5" className="px-4 py-6 text-center text-slate-400">Loading records...</td>
                </tr>
              )}
              {!isLoading && records.length === 0 && (
                <tr>
                  <td colSpan="5" className="px-4 py-6 text-center text-slate-400">No records found.</td>
                </tr>
              )}

              {records.map((record) => (
                <tr key={record._id}>
                  {/* userId was filled in by the server with the member's name and email */}
                  <td className="px-4 py-2 font-medium">
                    {record.userId?.name || record.userId?.username || 'Deleted user'}
                    <span className="block text-[10px] text-slate-400 font-mono">{record.userId?.email}</span>
                  </td>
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
          <form onSubmit={handleSave} className="bg-white rounded-lg max-w-md w-full p-4 space-y-3 shadow-xl">
            <h3 className="font-bold text-sm">Add Record</h3>
            {isError && <ErrorBox message={message} />}

            {/* Pick the member from a list (a MongoDB _id cannot be typed by hand) */}
            <select name="userId" value={form.userId} onChange={handleChange} required className={inputClass}>
              <option value="">Select a member...</option>
              {members.map((u) => (
                <option key={u._id} value={u._id}>{u.name || u.username} ({u.email})</option>
              ))}
            </select>

            <input name="height" type="number" step="any" value={form.height} onChange={handleChange} placeholder="Height (cm)" required className={inputClass} />
            <input name="weight" type="number" step="any" value={form.weight} onChange={handleChange} placeholder="Weight (kg)" required className={inputClass} />
            <input name="calories" type="number" value={form.calories} onChange={handleChange} placeholder="Calories" required className={inputClass} />
            <input name="steps" type="number" value={form.steps} onChange={handleChange} placeholder="Steps" required className={inputClass} />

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

export default RecordsAdmin;
