import { useEffect, useRef, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { updateProfile, verifyPassword, changePassword, resetStatus } from '../features/UserSlice';
import { getBills } from '../features/StoreSlice';
import { ProfileValidation } from '../validations/ProfileValidation';
import { ChangePasswordValidation } from '../validations/ChangePasswordValidation';
import Avatar from './Avatar';

// Renders the user profile, location map, password renewal, and bills
const Profile = () => {
  // _________
  // STATE & REDUX (User info, bills, location, and password renewal lock)
  // _________
  const dispatch = useDispatch();
  const { user, isSaving, isError, message } = useSelector((state) => state.user);
  const { bills, isLoading: billsLoading } = useSelector((state) => state.store);
  const isAdmin = user?.role?.toLowerCase() === 'admin';

  const [statusMessage, setStatusMessage] = useState('');
  const [noChangeMessage, setNoChangeMessage] = useState('');
  const [locationError, setLocationError] = useState('');
  const [locationSuccess, setLocationSuccess] = useState('');
  const [locating, setLocating] = useState(false);
  const [detectingCountry, setDetectingCountry] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [pickedLocation, setPickedLocation] = useState(user?.location || null);
  const [pickedCountry, setPickedCountry] = useState(user?.country || '');
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);

  const isMapVisible = Boolean(user?.showLocation || mapOpen);
  const activeLocation = pickedLocation || user?.location;
  const savedLat = activeLocation?.lat;
  const savedLng = activeLocation?.lng;
  const hasSavedCoords = typeof savedLat === 'number' && typeof savedLng === 'number';

  // Fetch country name from OpenStreetMap Nominatim for the selected coordinates
  const lookupCountry = async (lat, lng) => {
    setDetectingCountry(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=en`
      );
      const data = await res.json();
      setPickedCountry(data.address?.country || '');
    } catch {
      setPickedCountry('');
    } finally {
      setDetectingCountry(false);
    }
  };

  const [passwordVerified, setPasswordVerified] = useState(false);
  const [checkingPassword, setCheckingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');

  // _________
  // EFFECTS (Reset status and load member bills)
  // _________
  useEffect(() => {
    dispatch(resetStatus());
    if (!isAdmin && user?._id) {
      dispatch(getBills(user._id));
    }
  }, [dispatch, isAdmin, user?._id]);

  // Create the interactive OpenStreetMap and detect country on click
  useEffect(() => {
    if (!isMapVisible || !mapContainerRef.current) return undefined;

    const map = L.map(mapContainerRef.current).setView([21.5, 57.0], 5);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: 'OpenStreetMap'
    }).addTo(map);

    map.on('click', (e) => {
      const location = {
        lat: Number(e.latlng.lat.toFixed(5)),
        lng: Number(e.latlng.lng.toFixed(5))
      };
      setLocationError('');
      setLocationSuccess('');
      setPickedLocation(location);
      lookupCountry(location.lat, location.lng);
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, [isMapVisible]);

  // Center the map and place a marker whenever saved coordinates exist or update
  useEffect(() => {
    const map = mapRef.current;
    if (!isMapVisible || !map) return;

    if (hasSavedCoords) {
      if (markerRef.current) {
        markerRef.current.setLatLng([savedLat, savedLng]);
      } else {
        markerRef.current = L.circleMarker([savedLat, savedLng], {
          radius: 8,
          color: '#0f172a',
          fillColor: '#ef4444',
          fillOpacity: 0.9
        }).addTo(map);
      }
      map.setView([savedLat, savedLng], Math.max(map.getZoom(), 13));
    } else if (markerRef.current) {
      markerRef.current.remove();
      markerRef.current = null;
    }
  }, [isMapVisible, hasSavedCoords, savedLat, savedLng]);

  // _________
  // LOCATION HANDLERS (Used in: Profile.jsx -> Account Overview button)
  // _________
  // Reads the real device location on click, or opens OpenStreetMap picker if OS blocks GPS
  const handleShowLocation = () => {
    setLocationError('');
    setLocationSuccess('');
    if (!navigator.geolocation) {
      setMapOpen(true);
      setLocationError('This browser cannot share GPS location. Click anywhere on the map below to choose a location.');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const location = {
          lat: Number(position.coords.latitude.toFixed(5)),
          lng: Number(position.coords.longitude.toFixed(5))
        };
        setLocating(false);
        setMapOpen(true);
        setPickedLocation(location);
        lookupCountry(location.lat, location.lng);
      },
      () => {
        // Permission denied or OS location turned off: open map picker without fake coordinates
        setLocating(false);
        setMapOpen(true);
        setLocationError('GPS location is off or blocked. Click anywhere on the map below to choose your location.');
      }
    );
  };

  // Saves the detected country and selected location to the user's profile
  const handleSaveCountry = async () => {
    setLocationError('');
    setLocationSuccess('');
    if (!pickedCountry) {
      setLocationError('Please click a country on the map first.');
      return;
    }
    const result = await dispatch(
      updateProfile({
        _id: user._id,
        showLocation: true,
        location: pickedLocation,
        country: pickedCountry
      })
    );
    if (updateProfile.fulfilled.match(result)) {
      setLocationSuccess(`Country saved: ${pickedCountry}`);
    }
  };

  // Hides the map and clears the saved location and country
  const handleHideLocation = async () => {
    setLocationError('');
    setLocationSuccess('');
    setMapOpen(false);
    setPickedLocation(null);
    setPickedCountry('');
    await dispatch(updateProfile({ _id: user._id, showLocation: false, location: null, country: '' }));
  };

  // _________
  // PROFILE SAVE HANDLER (Used in: Profile.jsx -> Edit Profile form)
  // _________
  // Checks for actual edits and saves updated profile fields to the server
  const handleProfileSubmit = async (values) => {
    setStatusMessage('');
    setNoChangeMessage('');

    const nextUsername = values.username.trim();
    const nextName = values.name.trim();
    const nextPhone = values.phone.trim();

    const hasChanges =
      nextUsername !== (user.username || '') ||
      nextName !== (user.name || '') ||
      nextPhone !== (user.phone || '');

    if (!hasChanges) {
      setNoChangeMessage('No changes detected — please make a change first.');
      return;
    }

    const result = await dispatch(
      updateProfile({
        _id: user._id,
        username: nextUsername,
        name: nextName,
        phone: nextPhone
      })
    );
    if (updateProfile.fulfilled.match(result)) {
      setStatusMessage('Profile updated successfully.');
    }
  };

  // _________
  // PASSWORD RENEW HANDLERS (Used in: Profile.jsx -> Renew Password section)
  // _________
  // Verifies the user's old password on the server to unlock new password fields
  const handleCheckOldPassword = async (oldPassword) => {
    setPasswordError('');
    setPasswordSuccess('');
    if (!oldPassword) {
      setPasswordError('Please enter your old password first.');
      setPasswordVerified(false);
      return;
    }

    setCheckingPassword(true);
    const result = await dispatch(verifyPassword({ userId: user._id, oldPassword }));
    setCheckingPassword(false);

    if (verifyPassword.fulfilled.match(result) && result.payload.valid) {
      setPasswordVerified(true);
      setPasswordSuccess('Old password verified. You can now set a new password.');
    } else {
      setPasswordVerified(false);
      setPasswordError(result.payload?.message || result.payload || 'Old password is incorrect.');
    }
  };

  // Submits the verified old password and new password to update credentials
  const handlePasswordSubmit = async (values, { resetForm }) => {
    setPasswordError('');
    setPasswordSuccess('');
    if (!passwordVerified) {
      setPasswordError('Please verify your old password first.');
      return;
    }

    const result = await dispatch(
      changePassword({
        userId: user._id,
        currentPassword: values.currentPassword,
        newPassword: values.newPassword
      })
    );
    if (changePassword.fulfilled.match(result)) {
      resetForm();
      setPasswordVerified(false);
      setPasswordSuccess('Password updated successfully.');
    } else {
      setPasswordError(result.payload || 'Could not update password.');
    }
  };

  // _________
  // RENDER (Account overview with Map + Edit Profile + Renew Password + My Bills)
  // _________
  return (
    <section className="space-y-6">
      <div className="border-b border-slate-200 pb-3">
        <h2 className="text-xl font-bold text-slate-900">My Profile</h2>
        <p className="text-xs text-slate-500">
          Update your profile details, renew your password, or show your location on a map.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* [SECTION: Account Overview & Location Map] */}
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
              <span className="font-semibold text-slate-900">{user.country || '-'}</span>
            </p>
            {/* [BUTTONS: GPS location / Pick on OpenStreetMap / Hide] */}
            <div className="pt-3 border-t border-slate-100 space-y-3">
              <div className="flex flex-wrap gap-2">
                <button
                  id="show-location-profile"
                  type="button"
                  onClick={handleShowLocation}
                  disabled={locating}
                  className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flat-btn cursor-pointer"
                >
                  {locating ? 'Detecting...' : 'Use My GPS Location'}
                </button>
                {!isMapVisible && (
                  <button
                    id="pick-map-profile"
                    type="button"
                    onClick={() => {
                      setLocationError('');
                      setMapOpen(true);
                    }}
                    className="px-3 py-1.5 border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold flat-btn cursor-pointer"
                  >
                    Pick on Map
                  </button>
                )}
                {isMapVisible && (
                  <button
                    id="hide-location-profile"
                    type="button"
                    onClick={handleHideLocation}
                    className="px-3 py-1.5 border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold flat-btn cursor-pointer"
                  >
                    Hide
                  </button>
                )}
              </div>

              {locationError && (
                <div className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">{locationError}</div>
              )}
              {locationSuccess && (
                <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded text-xs text-emerald-800">{locationSuccess}</div>
              )}

              {/* Interactive OpenStreetMap: click to detect country and save it */}
              {isMapVisible && (
                <div className="space-y-2">
                  <div
                    ref={mapContainerRef}
                    style={{ height: '220px' }}
                    className="relative z-0 w-full border border-slate-200 rounded cursor-crosshair"
                  />
                  <div className="flex items-center justify-between gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded">
                    <span className="text-xs text-slate-700">
                      Country: <b>{detectingCountry ? 'Detecting...' : pickedCountry || 'Click on map'}</b>
                    </span>
                    <button
                      id="save-country-profile"
                      type="button"
                      onClick={handleSaveCountry}
                      disabled={isSaving || detectingCountry || !pickedCountry}
                      className="px-3 py-1 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flat-btn cursor-pointer disabled:bg-slate-400"
                    >
                      Save Country
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="space-y-4">
          {/* [FORM: Edit Profile] */}
          <div className="flat-box overflow-hidden">
            <div className="p-3 border-b border-slate-200 bg-slate-50">
              <span className="font-bold text-xs text-slate-800">Edit Profile</span>
            </div>

            {/* [FORM: Edit Profile] */}
            {/* Add validation: edit Yup schema */}
            <Formik
              enableReinitialize
              initialValues={{
                username: user.username || '',
                name: user.name || '',
                email: user.email || '',
                phone: user.phone || ''
              }}
              validationSchema={ProfileValidation}
              onSubmit={handleProfileSubmit}
            >
              <Form noValidate className="p-4 space-y-3">
                {isError && message && (
          <div className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">{message}</div>
        )}
                {noChangeMessage && (
                  <p className="p-2.5 bg-amber-50 border border-amber-200 rounded text-xs text-amber-800">
                    {noChangeMessage}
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

                {/* [BUTTON: save-profile] */}
                {/* Change color: edit Tailwind class */}
                {/* Disable button: edit disabled={} */}
                <button
                  id="save-profile"
                  data-testid="save-profile"
                  type="submit"
                  disabled={isSaving}
                  className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flat-btn cursor-pointer"
                >
                  {isSaving ? 'Saving...' : 'Save Changes'}
                </button>
              </Form>
            </Formik>
          </div>

          {/* [FORM: Renew Password with Old Password Check] */}
          <div className="flat-box overflow-hidden">
            <div className="p-3 border-b border-slate-200 bg-slate-50">
              <span className="font-bold text-xs text-slate-800">Renew Password</span>
            </div>

            {/* [FORM: Edit Profile] */}
            {/* Add validation: edit Yup schema */}
            <Formik
              initialValues={{ currentPassword: '', newPassword: '', confirmPassword: '' }}
              validationSchema={ChangePasswordValidation}
              onSubmit={handlePasswordSubmit}
            >
              {({ values, handleChange }) => (
                <Form noValidate className="p-4 space-y-3">
                  {passwordError && (
          <div className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">{passwordError}</div>
        )}
                  {passwordSuccess && (
                    <p className="p-2.5 bg-emerald-50 border border-emerald-200 rounded text-xs text-emerald-800">
                      {passwordSuccess}
                    </p>
                  )}

                  <div>
                    <label htmlFor="currentPassword" className="block text-xs font-medium text-slate-700 mb-1">
                      Old Password
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="currentPassword"
                        name="currentPassword"
                        type="password"
                        value={values.currentPassword}
                        onChange={(e) => {
                          handleChange(e);
                          setPasswordVerified(false);
                        }}
                        className="w-full px-3 py-2 text-xs flat-input"
                      />
                      {/* [BUTTON: check-password-profile] */}
                      <button
                        id="check-password-profile"
                        data-testid="check-password-profile"
                        type="button"
                        onClick={() => handleCheckOldPassword(values.currentPassword)}
                        disabled={checkingPassword}
                        className="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flat-btn cursor-pointer shrink-0"
                      >
                        {checkingPassword ? 'Checking...' : 'Check'}
                      </button>
                    </div>
                    <ErrorMessage name="currentPassword" component="p" className="text-[11px] text-red-600 mt-1" />
                  </div>

                  <div>
                    <label htmlFor="newPassword" className="block text-xs font-medium text-slate-700 mb-1">
                      New Password
                    </label>
                    <Field
                      id="newPassword"
                      name="newPassword"
                      type="password"
                      disabled={!passwordVerified}
                      className="w-full px-3 py-2 text-xs flat-input disabled:bg-slate-100 disabled:text-slate-400"
                    />
                    <ErrorMessage name="newPassword" component="p" className="text-[11px] text-red-600 mt-1" />
                  </div>

                  <div>
                    <label htmlFor="confirmPassword" className="block text-xs font-medium text-slate-700 mb-1">
                      Confirm New Password
                    </label>
                    <Field
                      id="confirmPassword"
                      name="confirmPassword"
                      type="password"
                      disabled={!passwordVerified}
                      className="w-full px-3 py-2 text-xs flat-input disabled:bg-slate-100 disabled:text-slate-400"
                    />
                    <ErrorMessage name="confirmPassword" component="p" className="text-[11px] text-red-600 mt-1" />
                  </div>

                  {/* [BUTTON: update-password-profile] */}
                  {/* Disable button: edit disabled={} */}
                  <button
                    id="update-password-profile"
                    data-testid="update-password-profile"
                    type="submit"
                    disabled={!passwordVerified || isSaving}
                    className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flat-btn cursor-pointer disabled:bg-slate-400 disabled:cursor-not-allowed"
                  >
                    {isSaving ? 'Updating...' : 'Update Password'}
                  </button>
                </Form>
              )}
            </Formik>
          </div>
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
                    <td className="px-4 py-2 font-mono font-bold text-slate-900">
                      INV-{String(bill._id || '').slice(-6).toUpperCase()}
                    </td>
                    <td className="px-4 py-2 text-slate-600">
                      {(bill.items || []).map((item) => `${item.title} x${item.qty}`).join(', ')}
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
