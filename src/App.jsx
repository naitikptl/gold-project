import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { AdminProvider } from './contexts/AdminContext';
import { ShopProvider } from './contexts/ShopContext';
import Header from './components/Header';
import Home from './components/Home';
import Dashboard from './components/Dashboard';
import ShopSelection from './components/ShopSelection';
import ShopDetails from './components/ShopDetails';
import NewBill from './components/NewBill';
import MyBills from './components/MyBills';
import Receipt from './components/Receipt';
import ShopSetup from './components/ShopSetup';
import Customers from './components/Customers';
import CustomerHistory from './components/CustomerHistory';
import DatabaseDebug from './components/DatabaseDebug';
import ScanQR from './components/ScanQR';
import AdminDashboard from './components/AdminDashboard';
import CreateEmployeeToken from './components/CreateEmployeeToken';
import { 
  Login, 
  SignUpNew, 
  JoinShop, 
  AdminLogin, 
  AdminRegister,
  EmployeeLogin,
  PrivateRoute, 
  PrivateAdminRoute 
} from './components/Login';
import ErrorBoundary from './components/ErrorBoundary';
import 'bootstrap/dist/css/bootstrap.min.css';
import './App.css';

function App() {
  return (
    <ErrorBoundary>
      <Router>
        <AuthProvider>
          <AdminProvider>
            <ShopProvider>
            <div className="App">
              <Header />
              <div className="main-content">
                <Routes>
                  <Route path="/" element={<Home />} />
                <Route path="/dashboard" element={
                <PrivateRoute>
                  <Dashboard />
                </PrivateRoute>
              } />
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<SignUpNew />} />
              <Route path="/employee-login" element={<EmployeeLogin />} />
              <Route path="/shop-setup" element={
                <PrivateRoute>
                  <ShopSetup />
                </PrivateRoute>
              } />
              <Route path="/shop-selection" element={
                <PrivateRoute>
                  <ShopSelection />
                </PrivateRoute>
              } />
              <Route path="/join-shop" element={
                <PrivateRoute>
                  <JoinShop />
                </PrivateRoute>
              } />
              <Route path="/shop-details" element={
                <PrivateRoute>
                  <ShopDetails />
                </PrivateRoute>
              } />
              <Route path="/new-bill" element={
                <PrivateRoute>
                  <NewBill />
                </PrivateRoute>
              } />
              <Route path="/my-bills" element={
                <PrivateRoute>
                  <MyBills />
                </PrivateRoute>
              } />
              <Route path="/customers" element={
                <PrivateRoute>
                  <Customers />
                </PrivateRoute>
              } />
              <Route path="/receipt/:billId" element={
                <PrivateRoute>
                  <Receipt />
                </PrivateRoute>
              } />
              <Route path="/customer-history/:phone" element={
                <PrivateRoute>
                  <CustomerHistory />
                </PrivateRoute>
              } />
              <Route path="/scan-qr" element={
                <PrivateRoute>
                  <ScanQR />
                </PrivateRoute>
              } />
              <Route path="/debug" element={
                <PrivateRoute>
                  <DatabaseDebug />
                </PrivateRoute>
              } />
              
              {/* Admin Routes */}
              <Route path="/admin/login" element={<AdminLogin />} />
              <Route path="/admin/register" element={<AdminRegister />} />
              <Route path="/admin/dashboard" element={
                <PrivateAdminRoute>
                  <AdminDashboard />
                </PrivateAdminRoute>
              } />
              <Route path="/admin/create-employee" element={
                <PrivateAdminRoute>
                  <CreateEmployeeToken />
                </PrivateAdminRoute>
              } />
            </Routes>
            </div>
            </div>
        </ShopProvider>
        </AdminProvider>
      </AuthProvider>
    </Router>
    </ErrorBoundary>
  );
}

export default App;
