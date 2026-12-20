import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getRecords } from '../../features/FitnessSlice';

// Renders the admin read-only table of all member measurement records
const AdminRecords = () => {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.user.user);
  const { records, isLoading, isError, message } = useSelector((state) => state.fitness);

  useEffect(() => {
    dispatch(getRecords(user?.email));
  }, [dispatch, user?.email]);

  return (
    <section>
      {isError && message && <p className="error-msg">{message}</p>}

      <div className="section">
        <h2 className="page-title">Measurement Records ({records.length})</h2>
        <p className="muted-text mb-md">Read-only view of member measurement logs.</p>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Email</th>
                <th>Date</th>
                <th>Height / Weight</th>
                <th>BMI</th>
                <th>Calories</th>
                <th>Steps</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && records.length === 0 && (
                <tr><td colSpan="6" className="text-center">Loading records...</td></tr>
              )}
              {!isLoading && records.length === 0 && (
                <tr><td colSpan="6" className="text-center">No records found.</td></tr>
              )}
              {records.map((record) => (
                <tr key={record._id}>
                  <td>{record.email || record.userId?.email || '-'}</td>
                  <td>{record.date ? new Date(record.date).toLocaleDateString() : '-'}</td>
                  <td>{record.height} cm / {record.weight} kg</td>
                  <td><b>{record.bmi}</b></td>
                  <td>{record.calories} kcal</td>
                  <td>{record.steps}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};

export default AdminRecords;
