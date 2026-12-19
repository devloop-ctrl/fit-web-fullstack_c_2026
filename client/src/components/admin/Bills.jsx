import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { getBills, updateBill, deleteBill } from '../../features/StoreSlice';

// Renders the admin read-only table of all customer invoices
const AdminBills = () => {
  // _________
  // STATE & REDUX (Bills list and frontend ?q= search query)
  // _________
  const dispatch = useDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = (searchParams.get('q') || '').trim().toLowerCase();
  const { bills, isLoading, isError, message } = useSelector((state) => state.store);

  // _________
  // EFFECTS (Load all customer invoices on mount)
  // _________
  useEffect(() => {
    dispatch(getBills());
  }, [dispatch]);

  // Search field: add property here
  const visibleBills = (Array.isArray(bills) ? bills : []).filter((bill) => {
    if (!query) return true;
    const invoiceId = `inv-${String(bill._id || '').slice(-6)}`.toLowerCase();
    const customer = (bill.customerName || bill.user?.name || bill.user?.username || '').toLowerCase();
    const email = (bill.email || bill.user?.email || '').toLowerCase();
    const itemsText = (Array.isArray(bill.items) ? bill.items : []).map((item) => item.title || '').join(' ').toLowerCase();
    const statusText = bill.isPaid ? 'paid' : 'pending';
    return (
      invoiceId.includes(query) ||
      customer.includes(query) ||
      email.includes(query) ||
      itemsText.includes(query) ||
      statusText.includes(query)
    );
  });

  // Toggles a bill between Paid and Pending (the server recalculates the total)
  const handleToggleStatus = (bill) => {
    dispatch(updateBill({ _id: bill._id, isPaid: !bill.isPaid }));
  };

  // Deletes a bill after confirmation
  const handleDelete = (id) => {
    if (window.confirm('Delete this invoice?')) dispatch(deleteBill(id));
  };

  // _________
  // RENDER (Bills Table)
  // _________
  return (
    <section className="space-y-4">
      {isError && message && (
        <div className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">{message}</div>
      )}

      {/* [SEARCH: Active Filter Banner] */}
      {query && (
        <div className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-200 rounded text-xs text-slate-700">
          <span>Showing results for: <b>{searchParams.get('q')}</b></span>
          {/* [BUTTON: clear-search-bills] */}
          <button id="clear-search-bills" onClick={() => setSearchParams({})} className="underline text-slate-900 cursor-pointer">
            Clear search
          </button>
        </div>
      )}

      {/* [TABLE: Invoices] */}
      <div className="flat-box overflow-hidden">
        <div className="p-3 border-b border-slate-200 bg-slate-50">
          <span className="font-bold text-xs text-slate-800">Billing &amp; Invoices ({visibleBills.length})</span>
          <p className="text-[11px] text-slate-500">Manage customer invoices.</p>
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
                    <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${bill.isPaid ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                      {bill.isPaid ? 'Paid' : 'Pending'}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-right whitespace-nowrap">
                    {/* [BUTTONS: status-bills-admin, delete-bills-admin] */}
                    <button id={`status-bills-admin-${bill._id}`} onClick={() => handleToggleStatus(bill)} className="mr-3 text-slate-700 hover:text-slate-900 cursor-pointer">
                      {bill.isPaid ? 'Mark Pending' : 'Mark Paid'}
                    </button>
                    <button id={`delete-bills-admin-${bill._id}`} onClick={() => handleDelete(bill._id)} className="text-red-600 hover:text-red-800 cursor-pointer">Delete</button>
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

/*
  =============================================================================
  CONNECTED PAGES & FILES FOR admin/Bills.jsx (/admin/bills)
  =============================================================================
  - client/src/App.jsx                   : Defines the /admin/bills route (Admin only).
  - client/src/components/Header.jsx     : Navigation link & navbar ?q= search bar.
  - client/src/components/Cart.jsx       : Member checkout page that creates bills.
  - client/src/features/StoreSlice.js    : Dispatches getBills(), reads state.store.bills.
  - server/index.js                      : API route GET/PUT/DELETE /api/bills.
  - server/models/Bills.js               : MongoDB schema for bills.
*/
