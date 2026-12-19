import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getRecords } from '../../features/FitnessSlice';

// Renders the admin read-only table of all member measurement records
const AdminRecords = () => {
  const dispatch = useDispatch();
  const { records, isLoading, isError, message } = useSelector((state) => state.fitness);

  // Load all member measurement records on mount
  useEffect(() => {
    dispatch(getRecords());
  }, [dispatch]);

  return (
    <section className="space-y-4">
      {isError && message && (
        <div className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">{message}</div>
      )}

      {/* Read-only Measurement Records table */}
      <div className="flat-box overflow-hidden">
        <div className="p-3 border-b border-slate-200 bg-slate-50">
          <span className="font-bold text-xs text-slate-800">Measurement Records ({records.length})</span>
          <p className="text-[11px] text-slate-500">Read-only view of member measurement logs.</p>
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
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flat-box p-3 bg-slate-50 text-xs text-slate-600">
        These records and selections help the admin understand users' health status, enabling better health improvements and more tailored services in the future.
      </div>
    </section>
  );
};

export default AdminRecords;
