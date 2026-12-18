import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { getWorkouts, setWorkoutCategory } from '../features/FitnessSlice';
import { updateProfile } from '../features/UserSlice';

// Renders workout routines with category and keyword filtering
const Workouts = () => {
  // _________
  // STATE & REDUX (Workouts list, active category filter, search query, and selected plan)
  // _________
  const dispatch = useDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = (searchParams.get('q') || '').trim().toLowerCase();
  const user = useSelector((state) => state.user.user);
  const { workouts, category, isLoading, isError, message } = useSelector((state) => state.fitness);
  const [selectedTitle, setSelectedTitle] = useState('');

  // _________
  // HANDLERS (Save selected workout to user's profile)
  // _________
  // Adds the chosen workout to the member's saved selectedWorkouts list
  const handleSelectWorkout = async (workout) => {
    setSelectedTitle(workout.title);
    if (!user?._id) return;
    const current = Array.isArray(user.selectedWorkouts) ? user.selectedWorkouts : [];
    const alreadyAdded = current.some((item) => item._id === workout._id);
    if (alreadyAdded) return;
    const nextWorkouts = [
      ...current,
      {
        _id: workout._id,
        title: workout.title,
        category: workout.category,
        difficulty: workout.difficulty,
        durationMins: workout.durationMins,
        exercises: workout.exercises
      }
    ];
    await dispatch(updateProfile({ _id: user._id, selectedWorkouts: nextWorkouts }));
  };

  // _________
  // EFFECTS (Fetch all workouts on mount)
  // _________
  useEffect(() => {
    dispatch(getWorkouts());
  }, [dispatch]);

  // Search field: add property here
  const visibleWorkouts = workouts.filter((w) => {
    if (category !== 'all' && w.category !== category) return false;
    if (!query) return true;
    return (
      (w.title || '').toLowerCase().includes(query) ||
      (w.category || '').toLowerCase().includes(query) ||
      (w.difficulty || '').toLowerCase().includes(query) ||
      (w.exercises || '').toLowerCase().includes(query)
    );
  });

  // _________
  // RENDER (Category filter buttons + Workout cards grid)
  // _________
  return (
    <section className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Workout Routines</h2>
          <p className="text-xs text-slate-500">Select a muscle group to view the exercise routine.</p>
        </div>

        {/* [BUTTONS: filter-*-workouts] */}
        <div className="flex gap-1 flex-wrap">
          <button
            id="filter-all-workouts"
            onClick={() => dispatch(setWorkoutCategory('all'))}
            className={`px-3 py-1 text-xs font-medium flat-btn cursor-pointer ${category === 'all' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'}`}
          >
            All
          </button>
          <button
            id="filter-upper-workouts"
            onClick={() => dispatch(setWorkoutCategory('Upper Body'))}
            className={`px-3 py-1 text-xs font-medium flat-btn cursor-pointer ${category === 'Upper Body' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'}`}
          >
            Upper Body
          </button>
          <button
            id="filter-lower-workouts"
            onClick={() => dispatch(setWorkoutCategory('Lower Body'))}
            className={`px-3 py-1 text-xs font-medium flat-btn cursor-pointer ${category === 'Lower Body' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'}`}
          >
            Lower Body
          </button>
          <button
            id="filter-cardio-workouts"
            onClick={() => dispatch(setWorkoutCategory('Cardio'))}
            className={`px-3 py-1 text-xs font-medium flat-btn cursor-pointer ${category === 'Cardio' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'}`}
          >
            Cardio
          </button>
        </div>
      </div>

      {/* [SEARCH: Active Filter Banner] */}
      {query && (
        <div className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-200 rounded text-xs text-slate-700">
          <span>Showing results for: <b>{searchParams.get('q')}</b></span>
          {/* [BUTTON: clear-search-workouts] */}
          <button id="clear-search-workouts" onClick={() => setSearchParams({})} className="underline text-slate-900 cursor-pointer">
            Clear search
          </button>
        </div>
      )}

      {isError && message && (
        <div className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">{message}</div>
      )}
      {selectedTitle && (
        <p className="p-2.5 bg-emerald-50 border border-emerald-200 rounded text-xs text-emerald-800">
          Selected workout plan: <b>{selectedTitle}</b>
        </p>
      )}

      {isLoading && workouts.length === 0 && (
        <p className="text-center text-xs text-slate-400 py-10">Loading workouts...</p>
      )}
      {!isLoading && visibleWorkouts.length === 0 && (
        <p className="text-center text-xs text-slate-400 py-10">No workouts in this category.</p>
      )}

      {/* [SECTION: Workout Cards] */}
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
              {/* [BUTTON: select-workouts] */}
              {/* Change color: edit Tailwind class */}
              <button
                id={`select-workouts-${w._id}`}
                data-testid="select-workouts"
                onClick={() => handleSelectWorkout(w)}
                className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white text-xs flat-btn cursor-pointer"
              >
                Select
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default Workouts;

/*
  =============================================================================
  CONNECTED PAGES & FILES FOR Workouts.jsx (/workouts)
  =============================================================================
  - client/src/App.jsx                       : Defines the /workouts route (Member only).
  - client/src/components/Header.jsx         : Navigation link & navbar ?q= search bar.
  - client/src/components/Profile.jsx        : Displays & manages the member's saved selectedWorkouts.
  - client/src/components/admin/Workouts.jsx : Admin page that manages the same workouts collection.
  - client/src/features/FitnessSlice.js      : Dispatches getWorkouts() & setWorkoutCategory().
  - client/src/features/UserSlice.js         : Dispatches updateProfile() to save selected workouts.
  - server/index.js                          : API routes GET /api/workouts & PUT /api/profile/:id.
  - server/models/Workouts.js                : MongoDB schema for workouts.
*/
