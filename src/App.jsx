import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ShopProvider } from './contexts/ShopContext';
import Header from './components/Header';
import Home from './components/Home';
import Dashboard from './components/Dashboard';
import ShopSelection from './components/ShopSelection';
import JoinShop from './components/JoinShop';
import ShopDetails from './components/ShopDetails';
import Login from './components/Login';
import SignUp from './components/SignUp';
import NewBill from './components/NewBill';
import MyBills from './components/MyBills';
import Receipt from './components/Receipt';
import ShopSetup from './components/ShopSetup';
import Customers from './components/Customers';
import CustomerHistory from './components/CustomerHistory';
import ScanQR from './components/ScanQR';
import PrivateRoute from './components/PrivateRoute';
import ErrorBoundary from './components/ErrorBoundary';
import 'bootstrap/dist/css/bootstrap.min.css';
import './App.css';

function App() {
  return (
    <ErrorBoundary>
      <Router>
        <AuthProvider>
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
              <Route path="/signup" element={<SignUp />} />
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
            </Routes>
            </div>
            </div>
        </ShopProvider>
      </AuthProvider>
    </Router>
    </ErrorBoundary>
  );
}

export default App;
