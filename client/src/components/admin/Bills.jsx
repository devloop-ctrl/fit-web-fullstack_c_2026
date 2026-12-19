import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { getBills } from '../../features/StoreSlice';

// Renders the admin read-only table of all customer invoices
const AdminBills = () => {
  const dispatch = useDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const { bills, isLoading, isError, message } = useSelector((state) => state.store);

  // Load all invoices when the page opens
  useEffect(() => {
    dispatch(getBills());
  }, [dispatch]);

  // Filter bills by customer name or email from the navbar search
  const visibleBills = bills.filter((bill) => {
    if (!query) return true;
    const name = bill.customerName || '';
    const email = bill.email || '';
    return name.includes(query) || email.includes(query);
  });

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

      {/* Read-only Invoices table */}
      <div className="flat-box overflow-hidden">
        <div className="p-3 border-b border-slate-200 bg-slate-50">
          <span className="font-bold text-xs text-slate-800">Billing & Invoices ({visibleBills.length})</span>
          <p className="text-[11px] text-slate-500">Read-only view of customer invoices.</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-white border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-4 py-2">Invoice #</th>
                <th className="px-4 py-2">Customer</th>
                <th className="px-4 py-2">Items</th>
                <th className="px-4 py-2">Total</th>
                <th className="px-4 py-2">Date</th>
                <th className="px-4 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && visibleBills.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-4 py-6 text-center text-slate-400">Loading invoices...</td>
                </tr>
              )}
              {!isLoading && visibleBills.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-4 py-6 text-center text-slate-400">No invoices found.</td>
                </tr>
              )}
              {visibleBills.map((bill) => (
                <tr key={bill._id} className="hover:bg-slate-50">
                  <td className="px-4 py-2 font-mono font-bold text-slate-900 whitespace-nowrap">
                    {bill._id}
                  </td>
                  <td className="px-4 py-2">
                    {bill.customerName}
                    <span className="block text-[10px] text-slate-400">{bill.email}</span>
                  </td>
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
                    <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-100 text-emerald-800">
                      Paid
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};

export default AdminBills;
