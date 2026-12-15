// ============================================================
// Route: /profile (members and admins)
// Shared page: view and edit your own details and picture,
// change your password, and (members only) see your bills
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import { FaPen, FaCamera } from 'react-icons/fa';
import { updateProfile, changePassword, resetStatus } from '../features/UserSlice';
import { getBills } from '../features/BillSlice';
import { addToast } from '../features/ToastSlice';
import { getProfileValidation, needsPassword } from '../validations/ProfileValidation';
import { ChangePasswordValidation } from '../validations/ChangePasswordValidation';
import Avatar from '../components/Avatar';
import ErrorBox from '../components/ErrorBox';
import { resizeImage } from '../utils/image';
import { showDate, invoiceNumber, formatItems, showDelivery } from '../utils/format';

// ------------------------------------------------------------
// 2. Constants
// ------------------------------------------------------------
const EMPTY_PASSWORD_FORM = { currentPassword: '', newPassword: '', confirmPassword: '' };

// The text boxes of the Edit Profile form: [field name, label, input type]
const PROFILE_INPUTS = [
  ['username', 'Username', 'text'],
  ['name', 'Full Name', 'text'],
  ['email', 'Email', 'email'],
  ['phone', 'Phone', 'tel']
];

const labelClass = 'block text-xs font-medium text-slate-700 mb-1';
const inputClass = 'w-full px-3 py-2 text-xs flat-input';
const errorClass = 'text-[11px] text-red-600 mt-1';

// ------------------------------------------------------------
// 3. Profile component
// ------------------------------------------------------------
const Profile = () => {
  // --- Data from Redux ---
  const dispatch = useDispatch();
  const { user, isLoading } = useSelector((state) => state.user);
  const {
    bills,
    isLoading: billsLoading,
    isError: billsError,
    message: billsMessage
  } = useSelector((state) => state.bill);
  const isAdmin = user.role === 'Admin';

  // --- Page state ---
  const [isEditing, setIsEditing] = useState(false);
  const [profileError, setProfileError] = useState('');   // server error for the details card
  const [pictureError, setPictureError] = useState('');   // "Choose an image file"
  const [passwordError, setPasswordError] = useState(''); // server error for the password card

  // --- Effects ---
  // When the page opens: clear old messages and (members only) load this person's bills
  useEffect(() => {
    dispatch(resetStatus());
    if (!isAdmin) dispatch(getBills(user._id));
  }, [dispatch, isAdmin, user._id]);

  // --- Functions ---

  // "Edit": open the form with no old messages
  const handleEdit = () => {
    setProfileError('');
    setPictureError('');
    setIsEditing(true);
  };

  // A picture was chosen: shrink it in the browser, then put it in the form
  const handlePictureChange = async (e, setFieldValue) => {
    setPictureError('');
    try {
      setFieldValue('picture', await resizeImage(e.target.files[0]));
    } catch (err) {
      setPictureError(err.message);
    }
    e.target.value = ''; // so the same file can be chosen again
  };

  // Runs after Formik has checked the fields with ProfileValidation
  const handleProfileSubmit = async (values) => {
    setProfileError('');
    const result = await dispatch(updateProfile({ _id: user._id, ...values }));

    if (updateProfile.fulfilled.match(result)) {
      setIsEditing(false);
      dispatch(addToast('Profile updated'));
    } else {
      setProfileError(result.payload);
    }
  };

  // Runs after Formik has checked the fields with ChangePasswordValidation
  const handlePasswordSubmit = async (values, { resetForm }) => {
    setPasswordError('');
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
    } else {
      setPasswordError(result.payload);
    }
  };

  // --- User detail rows (view mode) ---
  const details = [
    ['User ID', user._id],
    ['Username', user.username],
    ['Full Name', user.name || '-'],
    ['Email', user.email],
    ['Phone', user.phone || '-'],
    ['Role', user.role]
  ];

  // --- Starting values of the Edit Profile form ---
  const profileForm = {
    picture: user.picture || '',
    username: user.username,
    name: user.name || '',
    email: user.email,
    phone: user.phone || '',
    currentPassword: ''
  };

  // --- Render ---
  return (
    <section className="space-y-6">
      {/* ---------------- Page title ---------------- */}
      <div className="border-b border-slate-200 pb-3">
        <h2 className="text-xl font-bold text-slate-900">My Profile</h2>
        <p className="text-xs text-slate-500">
          {isAdmin
            ? 'View and edit your account details, and update your password.'
            : 'View and edit your account details, update your password, and check your bills.'}
        </p>
      </div>

      {/* ---------------- Details (view / edit) + Change password ---------------- */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* ---------------- Account details ---------------- */}
        <div className="flat-box overflow-hidden">
          <div className="p-3 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
            <span className="font-bold text-xs text-slate-800">{isEditing ? 'Edit Profile' : 'Account Details'}</span>
            {!isEditing && (
              <button
                onClick={handleEdit}
                className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white text-xs flat-btn cursor-pointer inline-flex items-center gap-1.5"
              >
                <FaPen className="text-[10px]" />Edit
              </button>
            )}
          </div>

          {/* ---------------- View mode ---------------- */}
          {!isEditing && (
            <div className="p-4 text-xs">
              <div className="flex items-center gap-3 pb-3">
                <Avatar user={user} size={64} />
                <div>
                  <p className="font-bold text-sm text-slate-900">{user.name || user.username}</p>
                  <p className="text-slate-500">{user.role}</p>
                </div>
              </div>

              <div className="divide-y divide-slate-100">
                {details.map(([label, value]) => (
                  <div key={label} className="py-2.5 flex justify-between items-center gap-4">
                    <span className="text-slate-500">{label}</span>
                    <span className="font-semibold text-slate-900 text-right break-all">{value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ---------------- Edit mode ---------------- */}
          {isEditing && (
            <Formik initialValues={profileForm} validationSchema={getProfileValidation(user)} onSubmit={handleProfileSubmit}>
              {({ values, setFieldValue }) => (
                <Form noValidate className="p-4 space-y-3">
                  {profileError && <ErrorBox message={profileError} />}

                  {/* Picture: preview + choose / remove */}
                  <div className="flex items-center gap-3">
                    <Avatar user={{ ...user, ...values }} size={64} />
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <label className="px-2.5 py-1 border border-slate-300 hover:bg-slate-50 text-xs flat-btn cursor-pointer inline-flex items-center gap-1.5">
                          <FaCamera className="text-[11px]" />Choose picture
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handlePictureChange(e, setFieldValue)}
                          />
                        </label>
                        {values.picture && (
                          <button
                            type="button"
                            onClick={() => setFieldValue('picture', '')}
                            className="px-2 py-1 text-xs text-red-600 hover:text-red-800 cursor-pointer"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      {pictureError && <p className={errorClass}>{pictureError}</p>}
                    </div>
                  </div>

                  {/* Username, full name, email, phone */}
                  {PROFILE_INPUTS.map(([name, label, type]) => (
                    <div key={name}>
                      <label htmlFor={`profile-${name}`} className={labelClass}>{label}</label>
                      <Field id={`profile-${name}`} name={name} type={type} className={inputClass} />
                      <ErrorMessage name={name} component="p" className={errorClass} />
                    </div>
                  ))}

                  {/* Only asked for when the username or email is being changed */}
                  {needsPassword(values, user) && (
                    <div>
                      <label htmlFor="profile-currentPassword" className={labelClass}>Current Password</label>
                      <Field id="profile-currentPassword" name="currentPassword" type="password" className={inputClass} />
                      <ErrorMessage name="currentPassword" component="p" className={errorClass} />
                    </div>
                  )}

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setIsEditing(false)}
                      className="px-3 py-1.5 border border-slate-200 text-xs flat-btn cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flat-btn cursor-pointer"
                    >
                      {isLoading ? 'Saving...' : 'Save'}
                    </button>
                  </div>
                </Form>
              )}
            </Formik>
          )}
        </div>

        {/* ---------------- Change password ---------------- */}
        <div className="flat-box overflow-hidden self-start">
          <div className="p-3 border-b border-slate-200 bg-slate-50">
            <span className="font-bold text-xs text-slate-800">Change Password</span>
          </div>

          <Formik initialValues={EMPTY_PASSWORD_FORM} validationSchema={ChangePasswordValidation} onSubmit={handlePasswordSubmit}>
            <Form noValidate className="p-4 space-y-3">
              {passwordError && <ErrorBox message={passwordError} />}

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

      {/* ---------------- My Bills (members only) ---------------- */}
      {!isAdmin && (
        <>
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
                    <th className="px-4 py-2">Delivery</th>
                    <th className="px-4 py-2">Date</th>
                    <th className="px-4 py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {billsLoading && bills.length === 0 && (
                    <tr>
                      <td colSpan="6" className="px-4 py-6 text-center text-slate-400">Loading bills...</td>
                    </tr>
                  )}
                  {!billsLoading && bills.length === 0 && (
                    <tr>
                      <td colSpan="6" className="px-4 py-6 text-center text-slate-400">No bills found.</td>
                    </tr>
                  )}

                  {bills.map((bill) => (
                    <tr key={bill._id} className="hover:bg-slate-50">
                      <td className="px-4 py-2 font-mono font-bold text-slate-900">{invoiceNumber(bill)}</td>
                      <td className="px-4 py-2 text-slate-600">{formatItems(bill.items)}</td>
                      <td className="px-4 py-2 font-mono font-semibold">${Number(bill.total).toFixed(2)}</td>
                      <td className="px-4 py-2 text-slate-600 whitespace-nowrap">{showDelivery(bill)}</td>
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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </section>
  );
};

export default Profile;
