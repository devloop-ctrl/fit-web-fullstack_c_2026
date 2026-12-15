// ============================================================
// Route: /admin/bills
// Admin page: invoices created by member checkouts (Read, mark paid/pending, Delete)
// A delivery invoice can show its delivery place on a Google Map.
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { Fragment, useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getBills, updateBill, deleteBill } from '../../features/BillSlice';
import { getShop } from '../../features/ShopSlice';
import { addToast } from '../../features/ToastSlice';
import ErrorBox from '../../components/ErrorBox';
import MapEmbed from '../../components/MapEmbed';
import { showDate, invoiceNumber, formatItems, showDelivery } from '../../utils/format';
import { directionsUrl } from '../../utils/location';

// ------------------------------------------------------------
// 2. AdminBills component
// ------------------------------------------------------------
const AdminBills = () => {
  // --- Data from Redux ---
  const dispatch = useDispatch();
  const { bills, isLoading, isError, message } = useSelector((state) => state.bill);
  const shop = useSelector((state) => state.shop.shop);

  // --- Page state ---
  const [mapBillId, setMapBillId] = useState(null); // the invoice whose map is open

  // --- Effects ---
  // READ: load every bill when the page opens, and the shop (for directions)
  useEffect(() => {
    dispatch(getBills());
    dispatch(getShop());
  }, [dispatch]);

  // --- Functions ---

  // "Show map" / "Hide map": show one invoice's delivery place at a time
  const handleToggleMap = (bill) => {
    setMapBillId(mapBillId === bill._id ? null : bill._id);
  };

  // UPDATE: switch between Paid and Pending
  const handleTogglePaid = async (bill) => {
    const result = await dispatch(updateBill({ _id: bill._id, isPaid: !bill.isPaid }));
    if (updateBill.fulfilled.match(result)) {
      dispatch(addToast(`${invoiceNumber(bill)} marked ${result.payload.isPaid ? 'paid' : 'pending'}`));
    }
  };

  // DELETE (removes the invoice only; stock is not put back)
  const handleDelete = async (bill) => {
    if (!window.confirm(`Delete invoice ${invoiceNumber(bill)}?`)) return;

    const result = await dispatch(deleteBill(bill._id));
    if (deleteBill.fulfilled.match(result)) {
      dispatch(addToast('Invoice deleted'));
    }
  };

  // --- Render ---
  return (
    <section className="space-y-4">
      {isError && <ErrorBox message={message} />}

      <div className="flat-box overflow-hidden">
        {/* ---------------- Title ---------------- */}
        <div className="p-3 border-b border-slate-200 bg-slate-50">
          <span className="font-bold text-xs text-slate-800">Billing &amp; Invoices ({bills.length})</span>
          <p className="text-[11px] text-slate-500">Invoices from member checkouts. Totals are calculated by the server and never change.</p>
        </div>

        {/* ---------------- Table ---------------- */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-white border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-4 py-2">Invoice #</th>
                <th className="px-4 py-2">Customer</th>
                <th className="px-4 py-2">Items</th>
                <th className="px-4 py-2">Amount</th>
                <th className="px-4 py-2">Delivery</th>
                <th className="px-4 py-2">Date</th>
                <th className="px-4 py-2">Status</th>
                <th className="px-4 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && bills.length === 0 && (
                <tr>
                  <td colSpan="8" className="px-4 py-6 text-center text-slate-400">Loading invoices...</td>
                </tr>
              )}
              {!isLoading && bills.length === 0 && (
                <tr>
                  <td colSpan="8" className="px-4 py-6 text-center text-slate-400">No invoices found.</td>
                </tr>
              )}

              {bills.map((bill) => (
                <Fragment key={bill._id}>
                  <tr className="hover:bg-slate-50">
                    <td className="px-4 py-2 font-mono font-bold text-slate-900 whitespace-nowrap">{invoiceNumber(bill)}</td>
                    <td className="px-4 py-2">
                      {bill.customerName}
                      <span className="block text-[10px] text-slate-400">{bill.email}</span>
                    </td>
                    <td className="px-4 py-2 max-w-xs text-slate-600">{formatItems(bill.items)}</td>
                    <td className="px-4 py-2 font-mono font-semibold">${Number(bill.total).toFixed(2)}</td>
                    <td className="px-4 py-2 text-slate-600 whitespace-nowrap">
                      {showDelivery(bill)}
                      {/* The map button sits under the distance, so opening a map never widens the table */}
                      {bill.location && (
                        <button onClick={() => handleToggleMap(bill)} className="block text-[11px] underline hover:text-black cursor-pointer">
                          {mapBillId === bill._id ? 'Hide map' : 'Show map'}
                        </button>
                      )}
                    </td>
                    <td className="px-4 py-2 text-slate-500">{showDate(bill.date)}</td>
                    <td className="px-4 py-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                          bill.isPaid ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {bill.isPaid ? 'Paid' : 'Pending'}
                      </span>
                    </td>
                    {/* On narrow screens the two buttons may go onto two lines instead of widening the table */}
                    <td className="px-4 py-2 text-right space-x-2">
                      <button onClick={() => handleTogglePaid(bill)} className="text-slate-600 hover:text-black cursor-pointer whitespace-nowrap">
                        {bill.isPaid ? 'Mark pending' : 'Mark paid'}
                      </button>
                      <button onClick={() => handleDelete(bill)} className="text-red-600 hover:text-red-800 cursor-pointer">Delete</button>
                    </td>
                  </tr>

                  {/* ---------------- The delivery place, under its invoice ---------------- */}
                  {mapBillId === bill._id && (
                    <tr>
                      <td colSpan="8" className="px-4 py-3 bg-slate-50">
                        <MapEmbed location={bill.location} height={220} title={`Delivery for ${invoiceNumber(bill)}`} />
                        {shop && (
                          <a
                            href={directionsUrl(shop.location, bill.location)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-block mt-2 text-slate-600 underline hover:text-black"
                          >
                            Directions from the shop
                          </a>
                        )}
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};

export default AdminBills;
