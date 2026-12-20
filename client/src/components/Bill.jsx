import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getBills } from '../features/StoreSlice';

// Displays bills: normal users see only their own bills; admins see all bills
const Bill = () => {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.user.user);
  const { bills, isLoading, isError, message } = useSelector((state) => state.store);
  const isAdmin = user?.role?.toLowerCase() === 'admin';

  // Fetch bills using the logged-in user's email
  useEffect(() => {
    if (user?.email) {
      dispatch(getBills(user.email));
    }
  }, [dispatch, user?.email]);

  return (
    <section className="space-y-4">
      <div className="border-b border-slate-200 pb-3">
        <h2 className="text-xl font-bold text-slate-900">{isAdmin ? 'All Bills' : 'My Bills'}</h2>
        <p className="text-xs text-slate-500">
          {isAdmin ? 'Invoices from all users.' : `Invoices for ${user?.email}.`}
        </p>
      </div>

      {isError && message && (
        <div className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">{message}</div>
      )}

      <div className="flat-box overflow-hidden">
        <div className="p-3 border-b border-slate-200 bg-slate-50">
          <span className="font-bold text-xs text-slate-800">Bills ({bills.length})</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-white border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-4 py-2">Bill ID</th>
                {isAdmin && <th className="px-4 py-2">Email</th>}
                <th className="px-4 py-2">Items</th>
                <th className="px-4 py-2">Total</th>
                <th className="px-4 py-2">Date</th>
                <th className="px-4 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && bills.length === 0 && (
                <tr>
                  <td colSpan={isAdmin ? 6 : 5} className="px-4 py-6 text-center text-slate-400">Loading bills...</td>
                </tr>
              )}
              {!isLoading && bills.length === 0 && (
                <tr>
                  <td colSpan={isAdmin ? 6 : 5} className="px-4 py-6 text-center text-slate-400">No bills found.</td>
                </tr>
              )}
              {bills.map((bill) => {
                const billStatus = bill.status || (bill.isPaid ? 'paid' : 'not checked');
                return (
                  <tr key={bill._id} className="hover:bg-slate-50">
                    <td className="px-4 py-2 font-mono font-bold text-slate-900 whitespace-nowrap">
                      {bill.billId || bill._id}
                    </td>
                    {isAdmin && <td className="px-4 py-2 text-slate-700">{bill.email}</td>}
                    <td className="px-4 py-2 text-slate-600">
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
