import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getBills } from '../features/StoreSlice';

// Displays bills: normal users see only their own bills; admins see all bills
const Bill = () => {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.user.user);
  const { bills, isLoading, isError, message } = useSelector((state) => state.store);
  const isAdmin = user?.role?.toLowerCase() === 'admin';

  useEffect(() => {
    if (user?.email) {
      dispatch(getBills(user.email));
    }
  }, [dispatch, user?.email]);

  return (
    <section>
      <div className="section">
        <h2 className="page-title">{isAdmin ? 'All Bills' : 'My Bills'}</h2>
        <p className="muted-text">
          {isAdmin ? 'Invoices from all users.' : `Invoices for ${user?.email}.`}
        </p>
      </div>

      {isError && message && <p className="error-msg">{message}</p>}

      <div className="section">
        <h3 className="section-title">Bills ({bills.length})</h3>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Bill ID</th>
                {isAdmin && <th>Email</th>}
                <th>Items</th>
                <th>Total</th>
                <th>Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && bills.length === 0 && (
                <tr>
                  <td colSpan={isAdmin ? 6 : 5} className="text-center">Loading bills...</td>
                </tr>
              )}
              {!isLoading && bills.length === 0 && (
                <tr>
                  <td colSpan={isAdmin ? 6 : 5} className="text-center">No bills found.</td>
                </tr>
              )}
              {bills.map((bill) => {
                const billStatus = bill.status || (bill.isPaid ? 'paid' : 'not checked');
                return (
                  <tr key={bill._id}>
                    <td><b>{bill.billId || bill._id}</b></td>
                    {isAdmin && <td>{bill.email}</td>}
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

export default Bill;
