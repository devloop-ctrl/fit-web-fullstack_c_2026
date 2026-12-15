// ============================================================
// Route: /admin/workouts
// Admin page: CRUD for workouts (Create, Read, Update, Delete)
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getWorkouts, addWorkout, updateWorkout, deleteWorkout, resetWorkoutStatus } from '../../features/WorkoutSlice';
import { addToast } from '../../features/ToastSlice';
import ErrorBox from '../../components/ErrorBox';

// ------------------------------------------------------------
// 2. Constants
// ------------------------------------------------------------
const emptyForm = { title: '', category: 'Upper Body', difficulty: 'Medium', durationMins: 40, exercises: '', needsEquipment: false };
const inputClass = 'w-full px-3 py-1.5 text-xs flat-input';

// ------------------------------------------------------------
// 3. AdminWorkouts component
// ------------------------------------------------------------
const AdminWorkouts = () => {
  // --- Data from Redux ---
  const dispatch = useDispatch();
  const { workouts, isLoading, isError, message } = useSelector((state) => state.workout);

  // --- Page state ---
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null); // null = creating a new workout
  const [form, setForm] = useState(emptyForm);

  // --- Effects ---
  // READ: load the workouts when the page opens
  useEffect(() => {
    dispatch(getWorkouts());
  }, [dispatch]);

  // --- Functions ---

  // Update one field when the admin types (checkboxes give true/false)
  const handleChange = (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm({ ...form, [e.target.name]: value });
  };

  // "+ Add Workout": open an empty form
  const handleAdd = () => {
    dispatch(resetWorkoutStatus());
    setEditId(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  // "Edit": open the form with the workout's data
  const handleEdit = (workout) => {
    dispatch(resetWorkoutStatus());
    setEditId(workout._id);
    setForm({ ...emptyForm, ...workout });
    setShowForm(true);
  };

  // "Save": CREATE or UPDATE (the server checks every rule again)
  const handleSave = async (e) => {
    e.preventDefault();
    const data = { ...form, durationMins: Number(form.durationMins) };
    const action = editId ? updateWorkout : addWorkout;
    const result = await dispatch(editId ? updateWorkout({ ...data, _id: editId }) : addWorkout(data));

    if (action.fulfilled.match(result)) {
      setShowForm(false);
      dispatch(addToast('Workout saved'));
    }
  };

  // "Delete": DELETE
  const handleDelete = async (id) => {
    if (!window.confirm('Delete this workout?')) return;

    const result = await dispatch(deleteWorkout(id));
    if (deleteWorkout.fulfilled.match(result)) {
      dispatch(addToast('Workout deleted'));
    }
  };

  // --- Render ---
  return (
    <section className="space-y-4">
      {isError && !showForm && <ErrorBox message={message} />}

      {/* ---------------- READ: workouts table ---------------- */}
      <div className="flat-box overflow-hidden">
        <div className="p-3 border-b border-slate-200 flex justify-between items-center bg-slate-50">
          <span className="font-bold text-xs text-slate-800">Workouts ({workouts.length})</span>
          <button onClick={handleAdd} className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white text-xs flat-btn cursor-pointer">
            + Add Workout
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-4 py-2">Title</th>
                <th className="px-4 py-2">Category</th>
                <th className="px-4 py-2">Difficulty</th>
                <th className="px-4 py-2">Duration</th>
                <th className="px-4 py-2">Equipment</th>
                <th className="px-4 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && workouts.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-4 py-6 text-center text-slate-400">Loading workouts...</td>
                </tr>
              )}
              {!isLoading && workouts.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-4 py-6 text-center text-slate-400">No workouts found.</td>
                </tr>
              )}

              {workouts.map((workout) => (
                <tr key={workout._id}>
                  <td className="px-4 py-2 font-medium">{workout.title}</td>
                  <td className="px-4 py-2">{workout.category}</td>
                  <td className="px-4 py-2">{workout.difficulty}</td>
                  <td className="px-4 py-2">{workout.durationMins} mins</td>
                  <td className="px-4 py-2">{workout.needsEquipment ? 'Yes' : 'No'}</td>
                  <td className="px-4 py-2 text-right space-x-2">
                    <button onClick={() => handleEdit(workout)} className="text-slate-600 hover:text-black cursor-pointer">Edit</button>
                    <button onClick={() => handleDelete(workout._id)} className="text-red-600 hover:text-red-800 cursor-pointer">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ---------------- CREATE / UPDATE form ---------------- */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="bg-white rounded-lg max-w-md w-full p-4 space-y-3 shadow-xl">
            <h3 className="font-bold text-sm">{editId ? 'Edit Workout' : 'Add Workout'}</h3>
            {isError && <ErrorBox message={message} />}

            <input name="title" value={form.title} onChange={handleChange} placeholder="Title" required className={inputClass} />

            <select name="category" value={form.category} onChange={handleChange} className={inputClass}>
              <option value="Upper Body">Upper Body</option>
              <option value="Lower Body">Lower Body</option>
              <option value="Cardio">Cardio</option>
            </select>

            <select name="difficulty" value={form.difficulty} onChange={handleChange} className={inputClass}>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>

            <label className="block text-xs text-slate-600">
              Duration (minutes)
              <input name="durationMins" type="number" min="5" max="180" value={form.durationMins} onChange={handleChange} required className={`${inputClass} mt-1`} />
            </label>

            <textarea name="exercises" value={form.exercises} onChange={handleChange} placeholder="Exercises" rows="3" required className={inputClass} />

            <label className="flex items-center gap-2 text-xs text-slate-600">
              <input name="needsEquipment" type="checkbox" checked={form.needsEquipment} onChange={handleChange} />
              Needs equipment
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

export default AdminWorkouts;
