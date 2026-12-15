// ============================================================
// App.jsx: the list of every page (route) in the app
//   Public routes -> anyone who is not signed in
//   Member routes -> signed-in members (Profile: any signed-in user)
//   Admin routes  -> signed-in admins only (pages in pages/admin/)
//   Fallback      -> any other address goes to /login
// One page = one route. Each page loads its own data when it opens.
// ============================================================

// ------------------------------------------------------------
// 1. Imports
// ------------------------------------------------------------
import { useSelector } from 'react-redux';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

// Shared layout parts
import Header from './components/Header';
import Footer from './components/Footer';
import ToastContainer from './components/ToastContainer';
import CartDrawer from './components/CartDrawer';

// Public pages
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import ResetPassword from './pages/ResetPassword';

// Member pages
import Calculators from './pages/Calculators';
import Store from './pages/Store';
import Workouts from './pages/Workouts';
import Profile from './pages/Profile';

// Admin pages
import AdminDashboard from './pages/admin/Dashboard';
import AdminBills from './pages/admin/Bills';
import AdminUsers from './pages/admin/Users';
import AdminTshirts from './pages/admin/Tshirts';
import AdminWorkouts from './pages/admin/Workouts';
import AdminRecords from './pages/admin/Records';

// ------------------------------------------------------------
// 2. App component
// ------------------------------------------------------------
const App = () => {
  // --- Data from Redux ---
  const user = useSelector((state) => state.user.user);
  const isAdmin = user?.role === 'Admin';
  const isMember = Boolean(user) && !isAdmin;

  // The first page a signed-in user sees
  const startPage = isAdmin ? '/admin' : '/calculators';

  // --- Route guards: show the page, or send the visitor to another page ---
  // /login sends a signed-in user on to their start page.
  const publicPage = (page) => (user ? <Navigate to={startPage} replace /> : page);
  const loginPage = (page) => (user ? page : <Navigate to="/login" replace />);
  const memberPage = (page) => (isMember ? page : <Navigate to="/login" replace />);
  const adminPage = (page) => (isAdmin ? page : <Navigate to="/login" replace />);

  // --- Render ---
  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col">
        <ToastContainer />
        <Header />

        <main className="max-w-6xl mx-auto px-4 py-6 flex-1 w-full">
          <Routes>
            {/* --- Public Routes --- */}
            <Route path="/" element={publicPage(<Home />)} />
            <Route path="/login" element={publicPage(<Login />)} />
            <Route path="/register" element={publicPage(<Register />)} />
            <Route path="/reset-password" element={publicPage(<ResetPassword />)} />

            {/* --- Member Routes (requires login) --- */}
            <Route path="/calculators" element={memberPage(<Calculators />)} />
            <Route path="/store" element={memberPage(<Store />)} />
            <Route path="/workouts" element={memberPage(<Workouts />)} />
            <Route path="/profile" element={loginPage(<Profile />)} />

            {/* --- Admin Routes (requires admin role) --- */}
            <Route path="/admin" element={adminPage(<AdminDashboard />)} />
            <Route path="/admin/bills" element={adminPage(<AdminBills />)} />
            <Route path="/admin/users" element={adminPage(<AdminUsers />)} />
            <Route path="/admin/tshirts" element={adminPage(<AdminTshirts />)} />
            <Route path="/admin/workouts" element={adminPage(<AdminWorkouts />)} />
            <Route path="/admin/records" element={adminPage(<AdminRecords />)} />

            {/* --- Fallback --- */}
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </main>

        {/* The cart is only for members */}
        {isMember && <CartDrawer />}

        <Footer />
      </div>
    </BrowserRouter>
  );
};

export default App;
