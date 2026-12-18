import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getWorkouts, addWorkout, updateWorkout, deleteWorkout, resetFitnessStatus } from '../../features/FitnessSlice';

// Renders the admin workouts CRUD management page
const AdminWorkouts = () => {
  // _________
  // STATE & REDUX (Workouts list and inline Add/Edit form fields)
  // _________
  const dispatch = useDispatch();
  const { workouts, isLoading, isSaving, isError, message } = useSelector((state) => state.fitness);

  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Upper Body');
  const [difficulty, setDifficulty] = useState('Medium');
  const [durationMins, setDurationMins] = useState(40);
  const [exercises, setExercises] = useState('');
  const [needsEquipment, setNeedsEquipment] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  // _________
  // EFFECTS (Load workouts on mount)
  // _________
  useEffect(() => {
    dispatch(getWorkouts());
  }, [dispatch]);

  // _________
  // HANDLERS (Open Add/Edit form, Save workout, Delete workout)
  // _________
  // Resets form fields and opens the inline form to add a new workout
  const handleAdd = () => {
    dispatch(resetFitnessStatus());
    setStatusMessage('');
    setEditId(null);
    setTitle('');
    setCategory('Upper Body');
    setDifficulty('Medium');
    setDurationMins(40);
    setExercises('');
    setNeedsEquipment(false);
    setShowForm(true);
  };

  // Loads an existing workout into the inline form for editing
  const handleEdit = (workout) => {
    dispatch(resetFitnessStatus());
    setStatusMessage('');
    setEditId(workout._id);
    setTitle(workout.title);
    setCategory(workout.category);
    setDifficulty(workout.difficulty);
    setDurationMins(workout.durationMins);
    setExercises(workout.exercises);
    setNeedsEquipment(Boolean(workout.needsEquipment));
    setShowForm(true);
  };

  // Creates a new workout or updates the edited workout on the server
  const handleSave = async (e) => {
    e.preventDefault();
    const data = { title, category, difficulty, durationMins: Number(durationMins), exercises, needsEquipment };
    const result = await dispatch(editId ? updateWorkout({ ...data, _id: editId }) : addWorkout(data));

    if (addWorkout.fulfilled.match(result) || updateWorkout.fulfilled.match(result)) {
      setShowForm(false);
      setStatusMessage('Workout saved.');
    }
  };

  // Deletes a workout directly without a popup
  const handleDelete = async (id) => {
    const result = await dispatch(deleteWorkout(id));
    if (deleteWorkout.fulfilled.match(result)) {
      setStatusMessage('Workout deleted.');
    }
  };

  // _________
  // RENDER (Inline Add/Edit form + Workouts CRUD table)
  // _________
  return (
    <section className="space-y-4">
      {isError && message && (
        <div className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">{message}</div>
      )}
      {statusMessage && (
        <p className="p-2.5 bg-emerald-50 border border-emerald-200 rounded text-xs text-emerald-800">{statusMessage}</p>
      )}

      {/* [FORM: Add / Edit Workout] */}
      {showForm && (
        <form onSubmit={handleSave} className="flat-box p-4 space-y-3">
          <h3 className="font-bold text-sm text-slate-900">{editId ? 'Edit Workout' : 'Add Workout'}</h3>

          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title"
            required
            className="w-full px-3 py-1.5 text-xs flat-input"
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-3 py-1.5 text-xs flat-input">
              <option value="Upper Body">Upper Body</option>
              <option value="Lower Body">Lower Body</option>
              <option value="Cardio">Cardio</option>
            </select>

            <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="w-full px-3 py-1.5 text-xs flat-input">
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>

            <input
              type="number"
              min="5"
              max="180"
              value={durationMins}
              onChange={(e) => setDurationMins(e.target.value)}
              placeholder="Duration (mins)"
              required
              className="w-full px-3 py-1.5 text-xs flat-input"
            />
          </div>

          <textarea
            value={exercises}
            onChange={(e) => setExercises(e.target.value)}
            placeholder="Exercises"
            rows="3"
            required
            className="w-full px-3 py-1.5 text-xs flat-input"
          />

          <label className="flex items-center gap-2 text-xs text-slate-600">
            <input type="checkbox" checked={needsEquipment} onChange={(e) => setNeedsEquipment(e.target.checked)} />
            Needs equipment
          </label>

          <div className="flex justify-end gap-2">
            {/* [BUTTON: cancel-workouts-admin] */}
            <button id="cancel-workouts-admin" type="button" onClick={() => setShowForm(false)} className="px-3 py-1.5 border border-slate-200 text-xs flat-btn cursor-pointer">
              Cancel
            </button>
            {/* [BUTTON: save-workouts-admin] */}
            {/* Change color: edit Tailwind class */}
            {/* Disable button: edit disabled={} */}
            <button id="save-workouts-admin" data-testid="save-workouts-admin" type="submit" disabled={isSaving} className="px-4 py-1.5 bg-slate-900 text-white text-xs flat-btn cursor-pointer">
              {isSaving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      )}

      {/* [TABLE: Workouts List] */}
      <div className="flat-box overflow-hidden">
        <div className="p-3 border-b border-slate-200 flex justify-between items-center bg-slate-50">
          <span className="font-bold text-xs text-slate-800">Workouts ({workouts.length})</span>
          {/* [BUTTON: add-workouts-admin] */}
          {/* Change color: edit Tailwind class */}
          <button id="add-workouts-admin" data-testid="add-workouts-admin" onClick={handleAdd} className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white text-xs flat-btn cursor-pointer">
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
                    {/* [BUTTON: edit-workouts-admin] */}
                    <button id={`edit-workouts-admin-${workout._id}`} onClick={() => handleEdit(workout)} className="text-slate-600 hover:text-black cursor-pointer">Edit</button>
                    {/* [BUTTON: delete-workouts-admin] */}
                    <button id={`delete-workouts-admin-${workout._id}`} onClick={() => handleDelete(workout._id)} className="text-red-600 hover:text-red-800 cursor-pointer">Delete</button>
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

export default AdminWorkouts;

/*
  =============================================================================
  CONNECTED PAGES & FILES FOR admin/Workouts.jsx (/admin/workouts)
  =============================================================================
  - client/src/App.jsx                  : Defines the /admin/workouts route (Admin only).
  - client/src/components/Header.jsx    : Navigation link to /admin/workouts.
  - client/src/components/Workouts.jsx  : Member workouts page that displays these workouts.
  - client/src/features/FitnessSlice.js : Dispatches getWorkouts, addWorkout, updateWorkout, deleteWorkout, resetFitnessStatus.
  - server/index.js                     : API routes GET/POST /api/workouts & PUT/DELETE /api/workouts/:id.
  - server/models/Workouts.js           : MongoDB schema for workouts.
*/
