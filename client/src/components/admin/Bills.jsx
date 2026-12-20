import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { getBills, markBillPaid, deleteBill } from '../../features/StoreSlice';

// Renders the admin invoices table with Mark Paid & Delete for "not checked" bills only
const AdminBills = () => {
  const dispatch = useDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const user = useSelector((state) => state.user.user);
  const { bills, isLoading, isError, message } = useSelector((state) => state.store);

  const boxStyle = { background: '#fff', border: '1px solid #ccc', padding: '16px', marginBottom: '16px', borderRadius: '4px' };
  const btnStyle = { border: '1px solid #333', background: '#eee', color: '#111', padding: '4px 10px', cursor: 'pointer', borderRadius: '3px', fontSize: '12px' };
  const cellStyle = { border: '1px solid #ccc', padding: '8px', textAlign: 'left' };

  useEffect(() => {
    dispatch(getBills(user?.email));
  }, [dispatch, user?.email]);

  const visibleBills = bills.filter((bill) => {
    if (!query) return true;
    const email = bill.email || '';
    return email.includes(query);
  });

  const handleMarkPaid = (bill) => {
    const billStatus = bill.status || (bill.isPaid ? 'paid' : 'not checked');
    if (billStatus !== 'not checked') return;
    dispatch(markBillPaid({ id: bill._id, email: user.email }));
  };

  const handleDelete = (bill) => {
    const billStatus = bill.status || (bill.isPaid ? 'paid' : 'not checked');
    if (billStatus !== 'not checked') return;
    if (window.confirm('Delete this bill?')) {
      dispatch(deleteBill({ id: bill._id, email: user.email }));
    }
  };

  return (
    <section>
      {isError && message && <p style={{ color: 'red', marginBottom: '10px' }}>{message}</p>}

      {query && (
        <div style={{ ...boxStyle, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Showing results for: <b>{query}</b></span>
          <button id="clear-search-bills" onClick={() => setSearchParams({})} style={btnStyle}>Clear search</button>
        </div>
      )}

      <div style={boxStyle}>
        <h2 style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '4px' }}>Billing & Invoices ({visibleBills.length})</h2>
        <p style={{ fontSize: '12px', color: '#555', marginBottom: '12px' }}>Mark "not checked" bills as paid or delete them. Paid bills are locked.</p>

        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: '#f2f2f2' }}>
              <th style={cellStyle}>Bill ID</th>
              <th style={cellStyle}>Email</th>
              <th style={cellStyle}>Items</th>
              <th style={cellStyle}>Total</th>
              <th style={cellStyle}>Date</th>
              <th style={cellStyle}>Status</th>
              <th style={cellStyle}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && visibleBills.length === 0 && (
              <tr><td colSpan="7" style={{ ...cellStyle, textAlign: 'center' }}>Loading invoices...</td></tr>
            )}
            {!isLoading && visibleBills.length === 0 && (
              <tr><td colSpan="7" style={{ ...cellStyle, textAlign: 'center' }}>No invoices found.</td></tr>
            )}
            {visibleBills.map((bill) => {
              const billStatus = bill.status || (bill.isPaid ? 'paid' : 'not checked');
              return (
                <tr key={bill._id}>
                  <td style={cellStyle}><b>{bill.billId || bill._id}</b></td>
                  <td style={cellStyle}>{bill.email}</td>
                  <td style={cellStyle}>
                    {bill.items.map((item, i) => (
                      <div key={i}>{item.title} x{item.qty}</div>
                    ))}
                  </td>
                  <td style={cellStyle}>${bill.total}</td>
                  <td style={cellStyle}>{new Date(bill.date).toLocaleDateString()}</td>
                  <td style={cellStyle}>{billStatus}</td>
                  <td style={cellStyle}>
                    {billStatus === 'not checked' ? (
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button id={`mark-paid-bill-${bill._id}`} type="button" onClick={() => handleMarkPaid(bill)} style={btnStyle}>
                          Mark Paid
                        </button>
                        <button id={`delete-bill-${bill._id}`} type="button" onClick={() => handleDelete(bill)} style={btnStyle}>
                          Delete
                        </button>
                      </div>
                    ) : (
                      <span style={{ color: '#777' }}>Locked</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
};

export default AdminBills;
