// ============================================================
// Route: /workouts
// Member page: workout routines loaded from the database, filtered by category
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getWorkouts, setWorkoutCategory } from '../features/WorkoutSlice';
import { addToast } from '../features/ToastSlice';
import ErrorBox from '../components/ErrorBox';

// ------------------------------------------------------------
// 2. Constants
// ------------------------------------------------------------
const CATEGORIES = ['all', 'Upper Body', 'Lower Body', 'Cardio'];

// ------------------------------------------------------------
// 3. WorkoutsMember component
// ------------------------------------------------------------
const WorkoutsMember = () => {
  // --- Data from Redux ---
  const dispatch = useDispatch();
  const { workouts, category, isLoading, isError, message } = useSelector((state) => state.workout);

  // --- Effects ---
  // READ: load the workouts when the page opens
  useEffect(() => {
    dispatch(getWorkouts());
  }, [dispatch]);

  // --- Calculated values ---
  // Show all workouts, or only the ones in the selected category
  const visibleWorkouts = category === 'all' ? workouts : workouts.filter((w) => w.category === category);

  // --- Functions ---

  // "Select" button on a workout card
  const handleSelect = (workout) => {
    dispatch(addToast(`Workout plan queued: ${workout.title}`));
  };

  // --- Render ---
  return (
    <section className="space-y-6">
      {/* ---------------- Page title + category buttons ---------------- */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Workout Routines</h2>
          <p className="text-xs text-slate-500">Select a muscle group to view the exercise routine.</p>
        </div>

        <div className="flex gap-1 flex-wrap">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => dispatch(setWorkoutCategory(c))}
              className={`px-3 py-1 text-xs font-medium flat-btn cursor-pointer ${
                category === c
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {c === 'all' ? 'All' : c}
            </button>
          ))}
        </div>
      </div>

      {/* ---------------- Error / loading / empty messages ---------------- */}
      {isError && <ErrorBox message={message} />}
      {isLoading && workouts.length === 0 && <p className="text-center text-xs text-slate-400 py-10">Loading workouts...</p>}
      {!isLoading && visibleWorkouts.length === 0 && (
        <p className="text-center text-xs text-slate-400 py-10">No workouts in this category.</p>
      )}

      {/* ---------------- Workout cards ---------------- */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {visibleWorkouts.map((w) => (
          <div key={w._id} className="flat-box p-4 flex flex-col justify-between space-y-3">
            <div>
              <div className="flex justify-between items-center text-xs mb-1">
                <span className="font-bold text-slate-500 uppercase tracking-wider text-[10px]">{w.category}</span>
                <span className="text-slate-400 font-mono">{w.durationMins} mins</span>
              </div>
              <h3 className="font-bold text-sm text-slate-900">{w.title}</h3>
              <div className="mt-2 text-xs text-slate-600 bg-slate-50 p-2.5 rounded border border-slate-100 font-mono">
                {w.exercises}
              </div>
            </div>

            <div className="flex justify-between items-center text-xs pt-2 border-t border-slate-100">
              <span className="text-slate-500">
                Level: <strong className="text-slate-800">{w.difficulty}</strong>
                {w.needsEquipment && (
                  <span className="ml-2 px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded text-[10px]">Equipment</span>
                )}
              </span>
              <button onClick={() => handleSelect(w)} className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white text-xs flat-btn cursor-pointer">
                Select
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default WorkoutsMember;
