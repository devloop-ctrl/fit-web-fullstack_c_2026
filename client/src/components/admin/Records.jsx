import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getRecords } from '../../features/FitnessSlice';

// Renders the admin read-only table of all member measurement records
const AdminRecords = () => {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.user.user);
  const { records, isLoading, isError, message } = useSelector((state) => state.fitness);

  const boxStyle = { background: '#fff', border: '1px solid #ccc', padding: '16px', marginBottom: '16px', borderRadius: '4px' };
  const cellStyle = { border: '1px solid #ccc', padding: '8px', textAlign: 'left' };

  useEffect(() => {
    dispatch(getRecords(user?.email));
  }, [dispatch, user?.email]);

  return (
    <section>
      {isError && message && <p style={{ color: 'red', marginBottom: '10px' }}>{message}</p>}

      <div style={boxStyle}>
        <h2 style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '4px' }}>Measurement Records ({records.length})</h2>
        <p style={{ fontSize: '12px', color: '#555', marginBottom: '12px' }}>Read-only view of member measurement logs.</p>

        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: '#f2f2f2' }}>
              <th style={cellStyle}>Email</th>
              <th style={cellStyle}>Date</th>
              <th style={cellStyle}>Height / Weight</th>
              <th style={cellStyle}>BMI</th>
              <th style={cellStyle}>Calories</th>
              <th style={cellStyle}>Steps</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && records.length === 0 && (
              <tr><td colSpan="6" style={{ ...cellStyle, textAlign: 'center' }}>Loading records...</td></tr>
            )}
            {!isLoading && records.length === 0 && (
              <tr><td colSpan="6" style={{ ...cellStyle, textAlign: 'center' }}>No records found.</td></tr>
            )}
            {records.map((record) => (
              <tr key={record._id}>
                <td style={cellStyle}>{record.email || record.userId?.email || '-'}</td>
                <td style={cellStyle}>{record.date ? new Date(record.date).toLocaleDateString() : '-'}</td>
                <td style={cellStyle}>{record.height} cm / {record.weight} kg</td>
                <td style={cellStyle}><b>{record.bmi}</b></td>
                <td style={cellStyle}>{record.calories} kcal</td>
                <td style={cellStyle}>{record.steps}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};

export default AdminRecords;
