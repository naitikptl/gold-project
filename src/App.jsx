import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { AdminProvider } from './contexts/AdminContext';
import { ShopProvider } from './contexts/ShopContext';
// Component imports organized by category
import { Header, Home, Dashboard } from './components/Common';
import { ErrorBoundary, DatabaseDebug, ScanQR, OwnerRedirect } from './components/Utils';
import { ShopSelection, ShopDetails, ShopSetup } from './components/Shop';
import { NewBill, MyBills, Receipt } from './components/Bills';
import { Customers, CustomerHistory } from './components/Customer';
import { 
  AdminDashboard, 
  CreateEmployeeToken, 
  AdminLogin, 
  AdminRegister, 
  PrivateAdminRoute 
} from './components/Admin';
import { 
  Login, 
  SignUpNew, 
  JoinShop, 
  EmployeeLogin,
  PrivateRoute
} from './components/Auth';
import EmployeeRegister from './components/Auth/EmployeeRegister';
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
                  <Route path="/" element={
                    <OwnerRedirect>
                      <Home />
                    </OwnerRedirect>
                  } />
                <Route path="/dashboard" element={
                <PrivateRoute>
                  <OwnerRedirect>
                    <Dashboard />
                  </OwnerRedirect>
                </PrivateRoute>
              } />
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<SignUpNew />} />
              <Route path="/employee-login" element={<EmployeeLogin />} />
              <Route path="/employee-register" element={<EmployeeRegister />} />
              <Route path="/shop-setup" element={
                <PrivateRoute>
                  <OwnerRedirect>
                    <ShopSetup />
                  </OwnerRedirect>
                </PrivateRoute>
              } />
              <Route path="/shop-selection" element={
                <PrivateRoute>
                  <OwnerRedirect>
                    <ShopSelection />
                  </OwnerRedirect>
                </PrivateRoute>
              } />
              <Route path="/join-shop" element={
                <PrivateRoute>
                  <OwnerRedirect>
                    <JoinShop />
                  </OwnerRedirect>
                </PrivateRoute>
              } />
              <Route path="/shop-details" element={
                <PrivateRoute>
                  <OwnerRedirect>
                    <ShopDetails />
                  </OwnerRedirect>
                </PrivateRoute>
              } />
              <Route path="/new-bill" element={
                <PrivateRoute>
                  <OwnerRedirect>
                    <NewBill />
                  </OwnerRedirect>
                </PrivateRoute>
              } />
              <Route path="/my-bills" element={
                <PrivateRoute>
                  <OwnerRedirect>
                    <MyBills />
                  </OwnerRedirect>
                </PrivateRoute>
              } />
              <Route path="/customers" element={
                <PrivateRoute>
                  <OwnerRedirect>
                    <Customers />
                  </OwnerRedirect>
                </PrivateRoute>
              } />
              <Route path="/receipt/:billId" element={
                <PrivateRoute>
                  <OwnerRedirect>
                    <Receipt />
                  </OwnerRedirect>
                </PrivateRoute>
              } />
              <Route path="/customer-history/:phone" element={
                <PrivateAdminRoute>
                  <CustomerHistory />
                </PrivateAdminRoute>
              } />
              <Route path="/scan-qr" element={
                <PrivateRoute>
                  <OwnerRedirect>
                    <ScanQR />
                  </OwnerRedirect>
                </PrivateRoute>
              } />
              <Route path="/debug" element={
                <PrivateRoute>
                  <OwnerRedirect>
                    <DatabaseDebug />
                  </OwnerRedirect>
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
