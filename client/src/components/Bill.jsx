import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getBills } from '../features/StoreSlice';

// Displays bills: normal users see only their own bills; admins see all bills
const Bill = () => {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.user.user);
  const { bills, isLoading, isError, message } = useSelector((state) => state.store);
  const isAdmin = user?.role?.toLowerCase() === 'admin';

  const boxStyle = { background: '#fff', border: '1px solid #ccc', padding: '16px', marginBottom: '16px', borderRadius: '4px' };
  const cellStyle = { border: '1px solid #ccc', padding: '8px', textAlign: 'left' };

  useEffect(() => {
    if (user?.email) {
      dispatch(getBills(user.email));
    }
  }, [dispatch, user?.email]);

  return (
    <section>
      <div style={boxStyle}>
        <h2 style={{ fontSize: '20px', fontWeight: 'bold' }}>{isAdmin ? 'All Bills' : 'My Bills'}</h2>
        <p style={{ fontSize: '12px', color: '#555' }}>
          {isAdmin ? 'Invoices from all users.' : `Invoices for ${user?.email}.`}
        </p>
      </div>

      {isError && message && <p style={{ color: 'red', marginBottom: '10px' }}>{message}</p>}

      <div style={boxStyle}>
        <h3 style={{ fontWeight: 'bold', marginBottom: '10px' }}>Bills ({bills.length})</h3>

        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: '#f2f2f2' }}>
              <th style={cellStyle}>Bill ID</th>
              {isAdmin && <th style={cellStyle}>Email</th>}
              <th style={cellStyle}>Items</th>
              <th style={cellStyle}>Total</th>
              <th style={cellStyle}>Date</th>
              <th style={cellStyle}>Status</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && bills.length === 0 && (
              <tr>
                <td colSpan={isAdmin ? 6 : 5} style={{ ...cellStyle, textAlign: 'center' }}>Loading bills...</td>
              </tr>
            )}
            {!isLoading && bills.length === 0 && (
              <tr>
                <td colSpan={isAdmin ? 6 : 5} style={{ ...cellStyle, textAlign: 'center' }}>No bills found.</td>
              </tr>
            )}
            {bills.map((bill) => {
              const billStatus = bill.status || (bill.isPaid ? 'paid' : 'not checked');
              return (
                <tr key={bill._id}>
                  <td style={cellStyle}><b>{bill.billId || bill._id}</b></td>
                  {isAdmin && <td style={cellStyle}>{bill.email}</td>}
                  <td style={cellStyle}>
                    {bill.items.map((item, i) => (
                      <div key={i}>{item.title} x{item.qty}</div>
                    ))}
                  </td>
                  <td style={cellStyle}>${bill.total}</td>
                  <td style={cellStyle}>{new Date(bill.date).toLocaleDateString()}</td>
                  <td style={cellStyle}>{billStatus}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
};

export default Bill;
