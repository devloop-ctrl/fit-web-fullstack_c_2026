import { useSelector } from 'react-redux';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import './App.css';

import Header from './components/Header';
import Footer from './components/Footer';
import Home from './components/Home';
import About from './components/About';
import Login from './components/Login';
import Registration from './components/Registration';
import Calculators from './components/Calculators';
import Store from './components/Store';
import Cart from './components/Cart';
import Bill from './components/Bill';
import Map from './components/Map';
import Profile from './components/Profile';
import EditProfile from './components/EditProfile';
import Resetpassword from './components/Resetpassword';
import Workouts from './components/Workouts';

import AdminBills from './components/admin/Bills';
import AdminUsers from './components/admin/Users';
import AdminTshirts from './components/admin/Tshirts';
import AdminRecords from './components/admin/Records';
import AdminProfile from './components/admin/AdminProfile';
import AdminEditProfile from './components/admin/AdminEditProfile';
import AdminWorkoutAdd from './components/admin/adminworkoutAdd';
import AdminWorkoutDelete from './components/admin/adminworkoutDelete';
import AdminWorkoutUpdate from './components/admin/adminworkoutUpdate';

const App = () => {
  // _________
  // AUTH GUARDS
  // _________
  // Block guest: check email
  const email = useSelector((state) => state.user.user?.email);
  const role = useSelector((state) => state.user.user?.role);
  const isLoggedIn = Boolean(email);
  // Admin only: check role === 'admin'; any other logged-in user is treated as member (prevents redirect loops)
  const isAdmin = isLoggedIn && role?.toLowerCase() === 'admin';
  const isMember = isLoggedIn && !isAdmin;
  // Redirect home: change path
  const startPage = isAdmin ? '/admin/bills' : '/calculators';

  // _________
  // ROUTES
  // _________
  return (
    <BrowserRouter>
      <div className="app-container">
        <Header />

        <main className="max-w-6xl mx-auto px-4 py-6 flex-1 w-full">
          <Routes>
            {/* Public routes */}
            <Route path="/" element={isLoggedIn ? <Navigate to={startPage} replace /> : <Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/login" element={isLoggedIn ? <Navigate to={startPage} replace /> : <Login />} />
            <Route path="/register" element={isLoggedIn ? <Navigate to={startPage} replace /> : <Registration />} />

            {/* Member routes */}
            <Route path="/calculators" element={isMember ? <Calculators /> : <Navigate to="/login" replace />} />
            <Route path="/store" element={isMember ? <Store /> : <Navigate to="/login" replace />} />
            <Route path="/cart" element={isMember ? <Cart /> : <Navigate to="/login" replace />} />
            <Route path="/bills" element={isLoggedIn ? <Bill /> : <Navigate to="/login" replace />} />
            <Route path="/map" element={isMember ? <Map /> : <Navigate to="/login" replace />} />
            <Route path="/workouts" element={isMember ? <Workouts /> : <Navigate to="/login" replace />} />
            <Route path="/profile" element={isMember ? <Profile /> : <Navigate to="/login" replace />} />
            <Route path="/edit-profile" element={isMember ? <EditProfile /> : <Navigate to="/login" replace />} />
            <Route path="/reset-password" element={isLoggedIn ? <Resetpassword /> : <Navigate to="/login" replace />} />

            {/* Admin routes */}
            <Route path="/admin" element={isAdmin ? <Navigate to="/admin/bills" replace /> : <Navigate to="/login" replace />} />
            <Route path="/admin/bills" element={isAdmin ? <AdminBills /> : <Navigate to="/login" replace />} />
            <Route path="/admin/users" element={isAdmin ? <AdminUsers /> : <Navigate to="/login" replace />} />
            <Route path="/admin/tshirts" element={isAdmin ? <AdminTshirts /> : <Navigate to="/login" replace />} />
            <Route path="/admin/records" element={isAdmin ? <AdminRecords /> : <Navigate to="/login" replace />} />
            <Route path="/admin/workouts/add" element={isAdmin ? <AdminWorkoutAdd /> : <Navigate to="/login" replace />} />
            <Route path="/admin/workouts/delete" element={isAdmin ? <AdminWorkoutDelete /> : <Navigate to="/login" replace />} />
            <Route path="/admin/workouts/update" element={isAdmin ? <AdminWorkoutUpdate /> : <Navigate to="/login" replace />} />
            <Route path="/admin/profile" element={isAdmin ? <AdminProfile /> : <Navigate to="/login" replace />} />
            <Route path="/admin/edit-profile" element={isAdmin ? <AdminEditProfile /> : <Navigate to="/login" replace />} />

            {/* Fallback redirect */}
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </main>

        <Footer />
      </div>
    </BrowserRouter>
  );
};

export default App;
