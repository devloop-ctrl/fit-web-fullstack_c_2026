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
      {isError && message && <p className="error-msg">{message}</p>}

      {query && (
        <div className="section row-between">
          <span>Showing results for: <b>{query}</b></span>
          <button id="clear-search-bills" onClick={() => setSearchParams({})} className="btn btn-sm btn-cancel">
            Clear search
          </button>
        </div>
      )}

      <div className="section">
        <h2 className="page-title">Billing & Invoices ({visibleBills.length})</h2>
        <p className="muted-text mb-md">Mark "not checked" bills as paid or delete them. Paid bills are locked.</p>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Bill ID</th>
                <th>Email</th>
                <th>Items</th>
                <th>Total</th>
                <th>Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && visibleBills.length === 0 && (
                <tr><td colSpan="7" className="text-center">Loading invoices...</td></tr>
              )}
              {!isLoading && visibleBills.length === 0 && (
                <tr><td colSpan="7" className="text-center">No invoices found.</td></tr>
              )}
              {visibleBills.map((bill) => {
                const billStatus = bill.status || (bill.isPaid ? 'paid' : 'not checked');
                return (
                  <tr key={bill._id}>
                    <td><b>{bill.billId || bill._id}</b></td>
                    <td>{bill.email}</td>
                    <td>
                      {bill.items.map((item, i) => (
                        <div key={i}>{item.title} x{item.qty}</div>
                      ))}
                    </td>
                    <td>${bill.total}</td>
                    <td>{new Date(bill.date).toLocaleDateString()}</td>
                    <td>
                      <span className={billStatus === 'paid' ? 'badge badge-paid' : 'badge badge-pending'}>
                        {billStatus}
                      </span>
                    </td>
                    <td className="nowrap">
                      {billStatus === 'not checked' ? (
                        <div className="row">
                          <button id={`mark-paid-bill-${bill._id}`} type="button" onClick={() => handleMarkPaid(bill)} className="btn btn-sm btn-primary">
                            Mark Paid
                          </button>
                          <button id={`delete-bill-${bill._id}`} type="button" onClick={() => handleDelete(bill)} className="btn btn-sm btn-delete">
                            Delete
                          </button>
                        </div>
                      ) : (
                        <span className="muted-text">Locked</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};

export default AdminBills;
