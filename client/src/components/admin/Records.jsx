import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getRecords, addRecord, updateRecord, deleteRecord, resetFitnessStatus } from '../../features/FitnessSlice';
import { getUsers } from '../../features/UserSlice';

// Renders the admin measurement records list and inline add-record form
const AdminRecords = () => {
  // _________
  // STATE & REDUX (Records list, members dropdown, and inline Add Record form)
  // _________
  const dispatch = useDispatch();
  const { records, isLoading, isSaving, isError, message } = useSelector((state) => state.fitness);
  const users = useSelector((state) => state.user.users);
  const members = users.filter((u) => u.role !== 'Admin');

  const today = new Date().toISOString().split('T')[0];
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [userId, setUserId] = useState('');
  const [date, setDate] = useState(today);
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('male');
  const [goal, setGoal] = useState('maintain');
  const [activity, setActivity] = useState('moderate');
  const [fatLossFocus, setFatLossFocus] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  // _________
  // EFFECTS (Load all records and users list on mount)
  // _________
  useEffect(() => {
    dispatch(getRecords());
    dispatch(getUsers());
  }, [dispatch]);

  // _________
  // HANDLERS (Open Add Record form, Save record, Delete record)
  // _________
  // Resets form fields and opens the inline form to add a member record
  const handleAdd = () => {
    dispatch(resetFitnessStatus());
    setStatusMessage('');
    setUserId('');
    setDate(today);
    setHeight('');
    setWeight('');
    setAge('');
    setGender('male');
    setGoal('maintain');
    setActivity('moderate');
    setFatLossFocus(false);
    setEditingId(null);
    setShowForm(true);
  };

  // Fills the form with an existing record so it can be edited
  const handleEdit = (record) => {
    dispatch(resetFitnessStatus());
    setStatusMessage('');
    setEditingId(record._id);
    setUserId(record.userId);
    setDate(record.date ? new Date(record.date).toISOString().split('T')[0] : today);
    setHeight(record.height);
    setWeight(record.weight);
    setAge(record.age);
    setGender(record.gender);
    setGoal(record.goal);
    setActivity(record.activity);
    setFatLossFocus(Boolean(record.fatLossFocus));
    setShowForm(true);
  };

  // Submits the new member measurement record to the server
  const handleSave = async (e) => {
    e.preventDefault();
    const data = {
      userId,
      date,
      height: Number(height),
      weight: Number(weight),
      age: Number(age),
      gender,
      goal,
      activity,
      fatLossFocus
    };

    // Update when editing, otherwise create
    const result = editingId
      ? await dispatch(updateRecord({ _id: editingId, ...data }))
      : await dispatch(addRecord(data));

    if (result.meta.requestStatus === 'fulfilled') {
      setShowForm(false);
      setStatusMessage(editingId ? 'Record updated.' : 'Record added.');
    }
  };

  // Deletes a measurement record directly without a popup
  const handleDelete = async (id) => {
    if (!window.confirm('Delete this record?')) return;
    const result = await dispatch(deleteRecord(id));
    if (deleteRecord.fulfilled.match(result)) {
      setStatusMessage('Record deleted.');
    }
  };

  // _________
  // RENDER (Inline Add Record form + Measurement Records table)
  // _________
  return (
    <section className="space-y-4">
      {isError && message && (
        <div className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">{message}</div>
      )}
      {statusMessage && (
        <p className="p-2.5 bg-emerald-50 border border-emerald-200 rounded text-xs text-emerald-800">{statusMessage}</p>
      )}

      {/* [FORM: Add Measurement Record] */}
      {showForm && (
        <form onSubmit={handleSave} className="flat-box p-4 space-y-3">
          <h3 className="font-bold text-sm text-slate-900">{editingId ? 'Edit' : 'Add'} Measurement Record</h3>

          <select value={userId} onChange={(e) => setUserId(e.target.value)} required disabled={Boolean(editingId)} className="w-full px-3 py-1.5 text-xs flat-input">
            <option value="">Select a member...</option>
            {members.map((u) => (
              <option key={u._id} value={u._id}>{u.userId} - {u.name || u.username} ({u.email})</option>
            ))}
          </select>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} required className="w-full px-3 py-1.5 text-xs flat-input" />
            <input type="number" step="any" value={height} onChange={(e) => setHeight(e.target.value)} placeholder="Height (cm)" required className="w-full px-3 py-1.5 text-xs flat-input" />
            <input type="number" step="any" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="Weight (kg)" required className="w-full px-3 py-1.5 text-xs flat-input" />
            <input type="number" step="1" value={age} onChange={(e) => setAge(e.target.value)} placeholder="Age" required className="w-full px-3 py-1.5 text-xs flat-input" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <select value={gender} onChange={(e) => setGender(e.target.value)} className="w-full px-3 py-1.5 text-xs flat-input">
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
            <select value={goal} onChange={(e) => setGoal(e.target.value)} className="w-full px-3 py-1.5 text-xs flat-input">
              <option value="lose">Weight Loss</option>
              <option value="maintain">Maintenance</option>
              <option value="gain">Muscle Gain</option>
            </select>
            <select value={activity} onChange={(e) => setActivity(e.target.value)} className="w-full px-3 py-1.5 text-xs flat-input">
              <option value="low">Low Activity</option>
              <option value="moderate">Moderate Activity</option>
              <option value="high">High Activity</option>
            </select>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-600">
            <input type="checkbox" checked={fatLossFocus} onChange={(e) => setFatLossFocus(e.target.checked)} />
            Fat-loss focus (+2000 steps)
          </label>

          <div className="flex justify-end gap-2">
            {/* [BUTTON: cancel-records-admin] */}
            <button id="cancel-records-admin" type="button" onClick={() => setShowForm(false)} className="px-3 py-1.5 border border-slate-200 text-xs flat-btn cursor-pointer">
              Cancel
            </button>
            {/* [BUTTON: save-records-admin] */}
            {/* Change color: edit Tailwind class */}
            {/* Disable button: edit disabled={} */}
            <button id="save-records-admin" data-testid="save-records-admin" type="submit" disabled={isSaving} className="px-4 py-1.5 bg-slate-900 text-white text-xs flat-btn cursor-pointer">
              {isSaving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      )}

      {/* [TABLE: Measurement Records] */}
      <div className="flat-box overflow-hidden">
        <div className="p-3 border-b border-slate-200 flex justify-between items-center bg-slate-50">
          <span className="font-bold text-xs text-slate-800">Measurement Records ({records.length})</span>
          {/* [BUTTON: add-records-admin] */}
          {/* Change color: edit Tailwind class */}
          <button id="add-records-admin" data-testid="add-records-admin" onClick={handleAdd} className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white text-xs flat-btn cursor-pointer">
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
                  <td colSpan="7" className="px-4 py-6 text-center text-slate-400">No records found.</td>
                </tr>
              )}
              {records.map((record) => (
                <tr key={record._id}>
                  <td className="px-4 py-2 font-medium">
                    {record.user?.name || record.user?.username || 'Member'}
                    <span className="block text-[10px] text-slate-400 font-mono">{record.user?.email}</span>
                  </td>
                  <td className="px-4 py-2 text-slate-500">
                    {record.date ? new Date(record.date).toLocaleDateString() : '-'}
                  </td>
                  <td className="px-4 py-2">{record.height} cm / {record.weight} kg</td>
                  <td className="px-4 py-2 font-bold">{record.bmi}</td>
                  <td className="px-4 py-2">{record.calories} kcal</td>
                  <td className="px-4 py-2">{record.steps}</td>
                  <td className="px-4 py-2 text-right">
                    {/* [BUTTONS: edit-records-admin, delete-records-admin] */}
                    <button id={`edit-records-admin-${record._id}`} onClick={() => handleEdit(record)} className="mr-3 text-slate-700 hover:text-slate-900 cursor-pointer">Edit</button>
                    <button id={`delete-records-admin-${record._id}`} onClick={() => handleDelete(record._id)} className="text-red-600 hover:text-red-800 cursor-pointer">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* [NOTE: Purpose of Measurement Records] */}
      <div className="flat-box p-3 bg-slate-50 text-xs text-slate-600">
        These records and selections help the admin understand users&apos; health status, enabling better health improvements and more tailored services in the future.
      </div>
    </section>
  );
};

export default AdminRecords;

/*
  =============================================================================
  CONNECTED PAGES & FILES FOR admin/Records.jsx (/admin/records)
  =============================================================================
  - client/src/App.jsx                    : Defines the /admin/records route (Admin only).
  - client/src/components/Header.jsx      : Navigation link to /admin/records.
  - client/src/components/Calculators.jsx : Member page that creates/views the same measurement records.
  - client/src/features/FitnessSlice.js   : Dispatches getRecords, addRecord, deleteRecord, resetFitnessStatus.
  - client/src/features/UserSlice.js      : Dispatches getUsers() to populate the members dropdown.
  - server/index.js                       : API routes GET/POST/PUT/DELETE /api/records.
  - server/models/Records.js              : MongoDB schema for records.
*/
