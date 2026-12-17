import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import { updateProfile, resetStatus } from '../features/UserSlice';
import { getBills } from '../features/StoreSlice';
import { ProfileValidation } from '../validations/ProfileValidation';
import Avatar from './Avatar';
import MapEmbed from './MapEmbed';
import { getCurrentLocation, detectCountry } from '../utils/location';

const Profile = () => {
  // _________
  // STATE & REDUX (Logged-in user, bills list, and optional location toggle state)
  // _________
  const dispatch = useDispatch();
  const { user, isSaving, isError, message } = useSelector((state) => state.user);
  const { bills, isLoading: billsLoading } = useSelector((state) => state.store);
  const isAdmin = user?.role === 'Admin';

  const [statusMessage, setStatusMessage] = useState('');
  const [showLocation, setShowLocation] = useState(Boolean(user?.showLocation));
  const [location, setLocation] = useState(user?.location || null);
  const [country, setCountry] = useState(user?.country || '');
  const [locationError, setLocationError] = useState('');
  const [locating, setLocating] = useState(false);

  // _________
  // EFFECTS (Reset status and load member bills)
  // _________
  useEffect(() => {
    dispatch(resetStatus());
    if (!isAdmin && user?._id) {
      dispatch(getBills(user._id));
    }
  }, [dispatch, isAdmin, user?._id]);

  // _________
  // HANDLERS (Toggle optional location/country and save profile/password changes)
  // _________
  const handleToggleLocation = async (checked) => {
    setShowLocation(checked);
    setLocationError('');
    if (!checked) {
      await dispatch(updateProfile({ _id: user._id, showLocation: false, country: '', location: null }));
      setLocation(null);
      setCountry('');
      setStatusMessage('Location sharing disabled.');
      return;
    }

    setLocating(true);
    try {
      const reading = await getCurrentLocation();
      setLocation(reading.location);
      const detected = await detectCountry(reading.location);
      setCountry(detected);
      await dispatch(
        updateProfile({
          _id: user._id,
          showLocation: true,
          country: detected,
          location: reading.location
        })
      );
      setStatusMessage(detected ? `Location enabled (${detected}).` : 'Location enabled.');
    } catch (err) {
      setLocationError(err.message);
    } finally {
      setLocating(false);
    }
  };

  const handleProfileSubmit = async (values, { setFieldValue }) => {
    setStatusMessage('');
    const payload = {
      _id: user._id,
      username: values.username.trim(),
      name: values.name.trim(),
      phone: values.phone.trim(),
      showLocation,
      country: showLocation ? country.trim() : '',
      location: showLocation ? location : null
    };
    if (values.password) {
      payload.password = values.password;
    }

    const result = await dispatch(updateProfile(payload));
    if (updateProfile.fulfilled.match(result)) {
      setStatusMessage('Profile updated successfully.');
      setFieldValue('password', '');
      setFieldValue('confirmPassword', '');
    }
  };

  // _________
  // RENDER (Account overview + Edit profile/password form + Member bills table)
  // _________
  return (
    <section className="space-y-6">
      <div className="border-b border-slate-200 pb-3">
        <h2 className="text-xl font-bold text-slate-900">My Profile</h2>
        <p className="text-xs text-slate-500">
          Update your profile details, change your password, or manage your optional location display.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* [SECTION: Account Overview & Optional Map/Country Toggle] */}
        <div className="flat-box overflow-hidden">
          <div className="p-3 border-b border-slate-200 bg-slate-50">
            <span className="font-bold text-xs text-slate-800">Account Overview</span>
          </div>

          <div className="p-4 text-xs space-y-3">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
              <Avatar user={user} size={56} />
              <div>
                <p className="font-bold text-sm text-slate-900">
                  {user.username}
                  {user.showLocation && user.country && (
                    <span className="ml-2 px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[11px] font-medium">
                      {user.country}
                    </span>
                  )}
                </p>
                <p className="text-slate-500">{user.role}</p>
              </div>
            </div>

            <p className="flex justify-between">
              <span className="text-slate-500">User ID</span>
              <span className="font-semibold text-slate-900">{user.userId || user._id}</span>
            </p>
            <p className="flex justify-between">
              <span className="text-slate-500">Username</span>
              <span className="font-semibold text-slate-900">{user.username}</span>
            </p>
            <p className="flex justify-between">
              <span className="text-slate-500">Full Name</span>
              <span className="font-semibold text-slate-900">{user.name || '-'}</span>
            </p>
            <p className="flex justify-between">
              <span className="text-slate-500">Email</span>
              <span className="font-semibold text-slate-900">{user.email}</span>
            </p>
            <p className="flex justify-between">
              <span className="text-slate-500">Phone</span>
              <span className="font-semibold text-slate-900">{user.phone || '-'}</span>
            </p>
            <p className="flex justify-between">
              <span className="text-slate-500">Country</span>
              <span className="font-semibold text-slate-900">
                {user.showLocation && user.country ? user.country : 'Hidden'}
              </span>
            </p>

            {/* [CHECKBOX: Optional Location Map & Country Toggle] */}
            <div className="pt-3 border-t border-slate-100 space-y-3">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showLocation}
                  onChange={(e) => handleToggleLocation(e.target.checked)}
                />
                Show my location map &amp; country next to my username
              </label>

              {locating && <p className="text-slate-500">Detecting your location...</p>}
              {locationError && (
                <p className="p-2 bg-red-50 border border-red-200 rounded text-red-700">{locationError}</p>
              )}

              {showLocation && (
                <div className="space-y-2">
                  <div>
                    <label htmlFor="country" className="block text-xs text-slate-600 mb-1">
                      Country / Region
                    </label>
                    <input
                      id="country"
                      type="text"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      placeholder="e.g. Oman"
                      className="w-full px-3 py-1.5 text-xs flat-input"
                    />
                  </div>
                  {location && <MapEmbed location={location} height={180} title="My location" />}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* [FORM: Edit Profile & Password] */}
        <div className="flat-box overflow-hidden">
          <div className="p-3 border-b border-slate-200 bg-slate-50">
            <span className="font-bold text-xs text-slate-800">Edit Profile &amp; Password</span>
          </div>

          <Formik
            enableReinitialize
            initialValues={{
              username: user.username || '',
              name: user.name || '',
              email: user.email || '',
              phone: user.phone || '',
              password: '',
              confirmPassword: ''
            }}
            validationSchema={ProfileValidation}
            onSubmit={handleProfileSubmit}
          >
            <Form noValidate className="p-4 space-y-3">
              {isError && (
                <p className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">
                  {message}
                </p>
              )}
              {statusMessage && (
                <p className="p-2.5 bg-emerald-50 border border-emerald-200 rounded text-xs text-emerald-800">
                  {statusMessage}
                </p>
              )}

              <div>
                <label htmlFor="profile-email" className="block text-xs font-medium text-slate-700 mb-1">
                  Email (read-only)
                </label>
                <Field
                  id="profile-email"
                  name="email"
                  type="email"
                  readOnly
                  disabled
                  className="w-full px-3 py-2 text-xs flat-input bg-slate-100 text-slate-500"
                />
              </div>

              <div>
                <label htmlFor="profile-username" className="block text-xs font-medium text-slate-700 mb-1">
                  Username
                </label>
                <Field id="profile-username" name="username" type="text" className="w-full px-3 py-2 text-xs flat-input" />
                <ErrorMessage name="username" component="p" className="text-[11px] text-red-600 mt-1" />
              </div>

              <div>
                <label htmlFor="profile-name" className="block text-xs font-medium text-slate-700 mb-1">
                  Full Name
                </label>
                <Field id="profile-name" name="name" type="text" className="w-full px-3 py-2 text-xs flat-input" />
                <ErrorMessage name="name" component="p" className="text-[11px] text-red-600 mt-1" />
              </div>

              <div>
                <label htmlFor="profile-phone" className="block text-xs font-medium text-slate-700 mb-1">
                  Phone
                </label>
                <Field id="profile-phone" name="phone" type="tel" className="w-full px-3 py-2 text-xs flat-input" />
                <ErrorMessage name="phone" component="p" className="text-[11px] text-red-600 mt-1" />
              </div>

              <div className="pt-2 border-t border-slate-100 space-y-3">
                <p className="text-[11px] text-slate-500">Leave password blank to keep your current password.</p>
                <div>
                  <label htmlFor="profile-password" className="block text-xs font-medium text-slate-700 mb-1">
                    New Password
                  </label>
                  <Field id="profile-password" name="password" type="password" className="w-full px-3 py-2 text-xs flat-input" />
                  <ErrorMessage name="password" component="p" className="text-[11px] text-red-600 mt-1" />
                </div>

                <div>
                  <label htmlFor="profile-confirmPassword" className="block text-xs font-medium text-slate-700 mb-1">
                    Confirm New Password
                  </label>
                  <Field id="profile-confirmPassword" name="confirmPassword" type="password" className="w-full px-3 py-2 text-xs flat-input" />
                  <ErrorMessage name="confirmPassword" component="p" className="text-[11px] text-red-600 mt-1" />
                </div>
              </div>

              {/* [BUTTON: Save Changes] */}
              <button
                type="submit"
                disabled={isSaving}
                className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flat-btn cursor-pointer"
              >
                {isSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </Form>
          </Formik>
        </div>
      </div>

      {/* [TABLE: Member Bills] */}
      {!isAdmin && (
        <div className="flat-box overflow-hidden">
          <div className="p-3 border-b border-slate-200 bg-slate-50">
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
                    <td className="px-4 py-2 font-mono font-bold text-slate-900">
                      INV-{bill._id.slice(-6).toUpperCase()}
                    </td>
                    <td className="px-4 py-2 text-slate-600">
                      {bill.items.map((item) => `${item.title} x${item.qty}`).join(', ')}
                    </td>
                    <td className="px-4 py-2 font-mono font-semibold">${Number(bill.total).toFixed(2)}</td>
                    <td className="px-4 py-2 text-slate-600">
                      {bill.deliveryMethod === 'delivery' ? `Delivery (${bill.distanceKm} km)` : 'Pickup'}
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
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
};

export default Profile;
