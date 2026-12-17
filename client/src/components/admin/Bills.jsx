import { Fragment, useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { getBills, getShop } from '../../features/StoreSlice';
import MapEmbed from '../MapEmbed';
import { directionsUrl } from '../../utils/location';

const AdminBills = () => {
  // _________
  // STATE & REDUX (Bills list, shop coordinates, and open map row ID)
  // _________
  const dispatch = useDispatch();
  const { bills, shop, isLoading, isError, message } = useSelector((state) => state.store);
  const [mapBillId, setMapBillId] = useState(null);

  // _________
  // EFFECTS (Load all invoices and shop location on mount)
  // _________
  useEffect(() => {
    dispatch(getBills());
    dispatch(getShop());
  }, [dispatch]);

  // _________
  // RENDER (Read-Only Bills Table with optional delivery map preview)
  // _________
  return (
    <section className="space-y-4">
      {isError && (
        <p className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">{message}</p>
      )}

      {/* [TABLE: Read-Only Invoices] */}
      <div className="flat-box overflow-hidden">
        <div className="p-3 border-b border-slate-200 bg-slate-50">
          <span className="font-bold text-xs text-slate-800">Billing &amp; Invoices ({bills.length})</span>
          <p className="text-[11px] text-slate-500">Read-only view of customer invoices.</p>
        </div>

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
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && bills.length === 0 && (
                <tr>
                  <td colSpan="7" className="px-4 py-6 text-center text-slate-400">Loading invoices...</td>
                </tr>
              )}
              {!isLoading && bills.length === 0 && (
                <tr>
                  <td colSpan="7" className="px-4 py-6 text-center text-slate-400">No invoices found.</td>
                </tr>
              )}
              {bills.map((bill) => (
                <Fragment key={bill._id}>
                  <tr className="hover:bg-slate-50">
                    <td className="px-4 py-2 font-mono font-bold text-slate-900 whitespace-nowrap">
                      INV-{bill._id.slice(-6).toUpperCase()}
                    </td>
                    <td className="px-4 py-2">
                      {bill.customerName}
                      <span className="block text-[10px] text-slate-400">{bill.email}</span>
                    </td>
                    <td className="px-4 py-2 max-w-xs text-slate-600">
                      {bill.items.map((item) => `${item.title} x${item.qty}`).join(', ')}
                    </td>
                    <td className="px-4 py-2 font-mono font-semibold">${Number(bill.total).toFixed(2)}</td>
                    <td className="px-4 py-2 text-slate-600 whitespace-nowrap">
                      {bill.deliveryMethod === 'delivery' ? `Delivery (${bill.distanceKm} km)` : 'Pickup'}
                      {/* [BUTTON: Show/Hide Delivery Map] */}
                      {bill.location && (
                        <button
                          onClick={() => setMapBillId(mapBillId === bill._id ? null : bill._id)}
                          className="block text-[11px] underline hover:text-black cursor-pointer"
                        >
                          {mapBillId === bill._id ? 'Hide map' : 'Show map'}
                        </button>
                      )}
                    </td>
                    <td className="px-4 py-2 text-slate-500">
                      {bill.date ? new Date(bill.date).toLocaleDateString() : '-'}
                    </td>
                    <td className="px-4 py-2">
                      <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${bill.isPaid ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                        {bill.isPaid ? 'Paid' : 'Pending'}
                      </span>
                    </td>
                  </tr>

                  {mapBillId === bill._id && bill.location && (
                    <tr>
                      <td colSpan="7" className="px-4 py-3 bg-slate-50">
                        <MapEmbed location={bill.location} height={220} title={`Delivery for ${bill._id}`} />
                        {shop?.location && (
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
