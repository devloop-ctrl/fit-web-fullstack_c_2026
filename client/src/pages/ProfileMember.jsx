// ============================================================
// Route: /profile
// Member page: view personal details (read-only), change password, and view bills
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import { changePassword, resetStatus } from '../features/UserSlice';
import { getBills } from '../features/BillSlice';
import { addToast } from '../features/ToastSlice';
import { ChangePasswordValidation } from '../validations/ChangePasswordValidation';
import ErrorBox from '../components/ErrorBox';

// ------------------------------------------------------------
// 2. Constants
// ------------------------------------------------------------
const EMPTY_PASSWORD_FORM = { currentPassword: '', newPassword: '', confirmPassword: '' };
const labelClass = 'block text-xs font-medium text-slate-700 mb-1';
const inputClass = 'w-full px-3 py-2 text-xs flat-input';
const errorClass = 'text-[11px] text-red-600 mt-1';

// Short invoice number from the last 6 characters of the MongoDB _id
const invoiceNumber = (bill) => `INV-${bill._id.slice(-6).toUpperCase()}`;

// ------------------------------------------------------------
// 3. ProfileMember component
// ------------------------------------------------------------
const ProfileMember = () => {
  // --- Data from Redux ---
  const dispatch = useDispatch();
  const { user, isLoading, isError, message } = useSelector((state) => state.user);
  const {
    bills,
    isLoading: billsLoading,
    isError: billsError,
    message: billsMessage
  } = useSelector((state) => state.bill);

  // --- Effects ---
  // When the page opens: clear old messages and load this member's bills
  useEffect(() => {
    dispatch(resetStatus());
    dispatch(getBills(user._id));
  }, [dispatch, user._id]);

  // --- Functions ---

  // Runs after Formik has checked the fields with ChangePasswordValidation
  const handlePasswordSubmit = async (values, { resetForm }) => {
    dispatch(resetStatus());

    const result = await dispatch(
      changePassword({
        userId: user._id,
        currentPassword: values.currentPassword,
        newPassword: values.newPassword
      })
    );

    if (changePassword.fulfilled.match(result)) {
      resetForm();
      dispatch(addToast(result.payload));
    }
  };

  // --- User detail rows (read-only) ---
  const details = [
    ['User ID', user._id],
    ['Username', user.username],
    ['Full Name', user.name || '-'],
    ['Email', user.email],
    ['Phone', user.phone || '-'],
    ['Role', user.role]
  ];

  // --- Render ---
  return (
    <section className="space-y-6">
      {/* ---------------- Page title ---------------- */}
      <div className="border-b border-slate-200 pb-3">
        <h2 className="text-xl font-bold text-slate-900">My Profile</h2>
        <p className="text-xs text-slate-500">View your account details, update your password, and check your bills.</p>
      </div>

      {/* ---------------- Details (read-only) + Change password ---------------- */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* ---------------- Account details ---------------- */}
        <div className="flat-box overflow-hidden">
          <div className="p-3 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
            <span className="font-bold text-xs text-slate-800">Account Details</span>
            <span className="px-2 py-0.5 bg-slate-200 text-slate-700 text-[10px] font-mono rounded">Read-Only</span>
          </div>

          <div className="p-4 divide-y divide-slate-100 text-xs">
            {details.map(([label, value]) => (
              <div key={label} className="py-2.5 flex justify-between items-center gap-4">
                <span className="text-slate-500">{label}</span>
                <span className="font-semibold text-slate-900 text-right break-all">{value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* ---------------- Change password ---------------- */}
        <div className="flat-box overflow-hidden">
          <div className="p-3 border-b border-slate-200 bg-slate-50">
            <span className="font-bold text-xs text-slate-800">Change Password</span>
          </div>

          <Formik initialValues={EMPTY_PASSWORD_FORM} validationSchema={ChangePasswordValidation} onSubmit={handlePasswordSubmit}>
            <Form noValidate className="p-4 space-y-3">
              {isError && <ErrorBox message={message} />}

              <div>
                <label htmlFor="currentPassword" className={labelClass}>Current Password</label>
                <Field id="currentPassword" name="currentPassword" type="password" className={inputClass} />
                <ErrorMessage name="currentPassword" component="p" className={errorClass} />
              </div>

              <div>
                <label htmlFor="newPassword" className={labelClass}>New Password</label>
                <Field id="newPassword" name="newPassword" type="password" className={inputClass} />
                <ErrorMessage name="newPassword" component="p" className={errorClass} />
              </div>

              <div>
                <label htmlFor="confirmPassword" className={labelClass}>Confirm New Password</label>
                <Field id="confirmPassword" name="confirmPassword" type="password" className={inputClass} />
                <ErrorMessage name="confirmPassword" component="p" className={errorClass} />
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flat-btn cursor-pointer"
              >
                {isLoading ? 'Updating...' : 'Update Password'}
              </button>
            </Form>
          </Formik>
        </div>
      </div>

      {/* ---------------- My Bills ---------------- */}
      {billsError && <ErrorBox message={billsMessage} />}

      <div className="flat-box overflow-hidden">
        <div className="p-3 border-b border-slate-200 flex justify-between items-center bg-slate-50">
          <span className="font-bold text-xs text-slate-800">My Bills ({bills.length})</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-white border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-4 py-2">Invoice #</th>
                <th className="px-4 py-2">Items</th>
                <th className="px-4 py-2">Amount</th>
                <th className="px-4 py-2">Date</th>
                <th className="px-4 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {billsLoading && bills.length === 0 && (
                <tr>
                  <td colSpan="5" className="px-4 py-6 text-center text-slate-400">Loading bills...</td>
                </tr>
              )}
              {!billsLoading && bills.length === 0 && (
                <tr>
                  <td colSpan="5" className="px-4 py-6 text-center text-slate-400">No bills found.</td>
                </tr>
              )}

              {bills.map((bill) => (
                <tr key={bill._id} className="hover:bg-slate-50">
                  <td className="px-4 py-2 font-mono font-bold text-slate-900">{invoiceNumber(bill)}</td>
                  <td className="px-4 py-2 text-slate-600">{bill.items}</td>
                  <td className="px-4 py-2 font-mono font-semibold">${Number(bill.total).toFixed(2)}</td>
                  <td className="px-4 py-2 text-slate-500">{bill.date}</td>
                  <td className="px-4 py-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                        bill.status === 'Paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {bill.status}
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

export default ProfileMember;
