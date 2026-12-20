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

  // Load all invoices for admin
  useEffect(() => {
    dispatch(getBills(user?.email));
  }, [dispatch, user?.email]);

  // Filter bills by email from the navbar search
  const visibleBills = bills.filter((bill) => {
    if (!query) return true;
    const email = bill.email || '';
    return email.includes(query);
  });

  // Update bill state from "not checked" to "paid" only
  const handleMarkPaid = (bill) => {
    const billStatus = bill.status || (bill.isPaid ? 'paid' : 'not checked');
    if (billStatus !== 'not checked') return;
    dispatch(markBillPaid({ id: bill._id, email: user.email }));
  };

  // Delete a bill only if its state is "not checked"
  const handleDelete = (bill) => {
    const billStatus = bill.status || (bill.isPaid ? 'paid' : 'not checked');
    if (billStatus !== 'not checked') return;
    if (window.confirm('Delete this bill?')) {
      dispatch(deleteBill({ id: bill._id, email: user.email }));
    }
  };

  return (
    <section className="space-y-4">
      {isError && message && (
        <div className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">{message}</div>
      )}

      {query && (
        <div className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-200 rounded text-xs text-slate-700">
          <span>Showing results for: <b>{query}</b></span>
          <button id="clear-search-bills" onClick={() => setSearchParams({})} className="underline text-slate-900 cursor-pointer">
            Clear search
          </button>
        </div>
      )}

      <div className="flat-box overflow-hidden">
        <div className="p-3 border-b border-slate-200 bg-slate-50">
          <span className="font-bold text-xs text-slate-800">Billing & Invoices ({visibleBills.length})</span>
          <p className="text-[11px] text-slate-500">Mark "not checked" bills as paid or delete them. Paid bills are locked.</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-white border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-4 py-2">Bill ID</th>
                <th className="px-4 py-2">Email</th>
                <th className="px-4 py-2">Items</th>
                <th className="px-4 py-2">Total</th>
                <th className="px-4 py-2">Date</th>
                <th className="px-4 py-2">Status</th>
                <th className="px-4 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && visibleBills.length === 0 && (
                <tr>
                  <td colSpan="7" className="px-4 py-6 text-center text-slate-400">Loading invoices...</td>
                </tr>
              )}
              {!isLoading && visibleBills.length === 0 && (
                <tr>
                  <td colSpan="7" className="px-4 py-6 text-center text-slate-400">No invoices found.</td>
                </tr>
              )}
              {visibleBills.map((bill) => {
                const billStatus = bill.status || (bill.isPaid ? 'paid' : 'not checked');
                return (
                  <tr key={bill._id} className="hover:bg-slate-50">
                    <td className="px-4 py-2 font-mono font-bold text-slate-900 whitespace-nowrap">
                      {bill.billId || bill._id}
                    </td>
                    <td className="px-4 py-2 text-slate-700">{bill.email}</td>
                    <td className="px-4 py-2 max-w-xs text-slate-600">
                      {bill.items.map((item, i) => (
                        <div key={i}>{item.title} x{item.qty}</div>
                      ))}
                    </td>
                    <td className="px-4 py-2 font-mono font-semibold">${bill.total}</td>
                    <td className="px-4 py-2 text-slate-500">
                      {new Date(bill.date).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                          billStatus === 'paid'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {billStatus}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-right whitespace-nowrap">
                      {billStatus === 'not checked' ? (
                        <div className="space-x-3">
                          <button
                            id={`mark-paid-bill-${bill._id}`}
                            type="button"
                            onClick={() => handleMarkPaid(bill)}
                            className="text-emerald-700 hover:text-emerald-900 font-semibold cursor-pointer"
                          >
                            Mark Paid
                          </button>
                          <button
                            id={`delete-bill-${bill._id}`}
                            type="button"
                            onClick={() => handleDelete(bill)}
                            className="text-red-600 hover:text-red-800 cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      ) : (
                        <span className="text-slate-400">Locked</span>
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
