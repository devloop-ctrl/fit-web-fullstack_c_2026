import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { getBills } from '../../features/StoreSlice';

// Renders the admin read-only table of all customer invoices (always Paid)
const AdminBills = () => {
  const dispatch = useDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = (searchParams.get('q') || '').trim().toLowerCase();
  const { bills, isLoading, isError, message } = useSelector((state) => state.store);

  // Load all customer invoices on mount
  useEffect(() => {
    dispatch(getBills());
  }, [dispatch]);

  // Filter bills by navbar ?q= search query
  const visibleBills = (Array.isArray(bills) ? bills : []).filter((bill) => {
    if (!query) return true;
    const invoiceId = `inv-${String(bill._id || '').slice(-6)}`.toLowerCase();
    const customer = (bill.customerName || bill.user?.name || bill.user?.username || '').toLowerCase();
    const email = (bill.email || bill.user?.email || '').toLowerCase();
    const itemsText = (Array.isArray(bill.items) ? bill.items : []).map((item) => item.title || '').join(' ').toLowerCase();
    return (
      invoiceId.includes(query) ||
      customer.includes(query) ||
      email.includes(query) ||
      itemsText.includes(query) ||
      'paid'.includes(query)
    );
  });

  return (
    <section className="space-y-4">
      {isError && message && (
        <div className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">{message}</div>
      )}

      {query && (
        <div className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-200 rounded text-xs text-slate-700">
          <span>Showing results for: <b>{searchParams.get('q')}</b></span>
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
                    INV-{String(bill._id || '').slice(-6).toUpperCase()}
                  </td>
                  <td className="px-4 py-2">
                    {bill.customerName || bill.user?.name || bill.user?.username || 'Member'}
                    <span className="block text-[10px] text-slate-400">{bill.email || bill.user?.email || '-'}</span>
                  </td>
                  <td className="px-4 py-2 max-w-xs text-slate-600">
                    {(Array.isArray(bill.items) ? bill.items : []).map((item) => `${item.title} x${item.qty}`).join(', ')}
                  </td>
                  <td className="px-4 py-2 font-mono font-semibold">${Number(bill.total || 0).toFixed(2)}</td>
                  <td className="px-4 py-2 text-slate-500">
                    {bill.date ? new Date(bill.date).toLocaleDateString() : '-'}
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
