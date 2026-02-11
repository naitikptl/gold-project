import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAdmin } from '../../contexts/AdminContext';
import { useShop } from '../../contexts/ShopContext';
import { getBillsByShop, getBillsByCustomer } from '../../services/billService';
import { getAllCustomers, recalculateCustomerStats } from '../../services/customerService';
import { getShopEmployees } from '../../services/shopService';
import apiRequest from '../../services/apiConfig';
import AdminGoldRates from './AdminGoldRates';

const AdminDashboard = () => {
  const { adminUser, shopOwnerData, getShopAnalytics, adminLogout, refreshAdminData, updateShopOwnerData, revokeEmployeeToken } = useAdmin();
  const { shopId } = useShop();
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState({
    totalRevenue: 0,
    totalWeight: 0,
    totalBills: 0,
    totalCustomers: 0,
    recentBills: [],
    topCustomers: []
  });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [isEditingShop, setIsEditingShop] = useState(false);
  const [editForm, setEditForm] = useState({
    shopName: '',
    ownerName: '',
    email: '',
    phone: '',
    address: '',
    gstNumber: ''
  });
  const [updateLoading, setUpdateLoading] = useState(false);
  const [revokeLoading, setRevokeLoading] = useState(null); // Track which token is being revoked
  const [deleteLoading, setDeleteLoading] = useState(null); // Track which token is being deleted
  const [allBills, setAllBills] = useState([]);
  const [allCustomers, setAllCustomers] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [pendingTokens, setPendingTokens] = useState([]);
  const [billsLoading, setBillsLoading] = useState(false);
  const [customersLoading, setCustomersLoading] = useState(false);
  const [employeesLoading, setEmployeesLoading] = useState(false);
  const [recalculatingStats, setRecalculatingStats] = useState(false);
  const [expandedCustomers, setExpandedCustomers] = useState(new Set());
  const [customerBills, setCustomerBills] = useState({});
  const [loadingCustomerBills, setLoadingCustomerBills] = useState({});
  const [showPermissionModal, setShowPermissionModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmModalData, setConfirmModalData] = useState({
    title: '',
    message: '',
    onConfirm: null,
    confirmText: 'Confirm',
    confirmClass: 'btn-danger'
  });
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [permissions, setPermissions] = useState({
    view_bills: false,
    create_bills: false,
    edit_bills: false,
    delete_bills: false,
    view_customers: false,
    manage_customers: false,
    view_reports: false,
    manage_inventory: false
  });

  useEffect(() => {
    const loadAnalytics = async () => {
      try {
        console.log('Loading analytics for admin:', adminUser?.uid);
        console.log('Shop owner data:', shopOwnerData);
        
        if (adminUser && shopOwnerData && shopOwnerData.id) {
          const data = await getShopAnalytics();
          if (data) {
            setAnalytics({
              totalRevenue: data.totalRevenue || 0,
              totalWeight: data.totalWeight || 0,
              totalBills: data.totalBills || 0,
              totalCustomers: data.totalCustomers || 0,
              recentBills: data.recentBills || [],
              topCustomers: data.topCustomers || []
            });
          }
        }
      } catch (error) {
        console.error('Error loading analytics:', error);
        // Keep default analytics values on error
      } finally {
        setLoading(false);
      }
    };

    if (adminUser && shopOwnerData) {
      loadAnalytics();
      // Initialize edit form with current data
      setEditForm({
        shopName: shopOwnerData.shop_name || shopOwnerData.name || '',
        ownerName: shopOwnerData.owner_name || adminUser.full_name || adminUser.fullName || '',
        email: shopOwnerData.shop_email || shopOwnerData.email || '',
        phone: shopOwnerData.shop_phone || shopOwnerData.phone || '',
        address: shopOwnerData.shop_address || shopOwnerData.address || '',
        gstNumber: shopOwnerData.gst_number || ''
      });
    } else {
      setLoading(false);
    }
  }, [adminUser, shopOwnerData]);

  // Load data when tab changes
  useEffect(() => {
    const currentShopId = shopId || shopOwnerData?.id;
    if (currentShopId || activeTab === 'employees') {
      switch (activeTab) {
        case 'allbills':
          loadAllBills();
          break;
        case 'allcustomers':
          loadAllCustomers();
          break;
        case 'employees':
          loadEmployees();
          break;
        default:
          break;
      }
    }
  }, [activeTab, shopId, shopOwnerData?.id]);

  const handleEditShop = () => {
    setIsEditingShop(true);
  };

  const handleCancelEdit = () => {
    setIsEditingShop(false);
    // Reset form to original data
    setEditForm({
      shopName: shopOwnerData.shop_name || shopOwnerData.name || '',
      ownerName: shopOwnerData.owner_name || adminUser.full_name || adminUser.fullName || '',
      email: shopOwnerData.shop_email || shopOwnerData.email || '',
      phone: shopOwnerData.shop_phone || shopOwnerData.phone || '',
      address: shopOwnerData.shop_address || shopOwnerData.address || '',
      gstNumber: shopOwnerData.gst_number || ''
    });
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setEditForm(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleUpdateShop = async (e) => {
    e.preventDefault();
    setUpdateLoading(true);
    try {
      // Map form fields to database field names
      const updateData = {
        shopName: editForm.shopName,
        shopAddress: editForm.address,
        shopPhone: editForm.phone,
        shopEmail: editForm.email,
        gstNumber: editForm.gstNumber
      };
      
      // Update shop owner document
      await updateShopOwnerData(updateData);
      setIsEditingShop(false);
      // Refresh admin data to show updated information
      await refreshAdminData();
    } catch (error) {
      console.error('Error updating shop information:', error);
      alert('Failed to update shop information. Please try again.');
    } finally {
      setUpdateLoading(false);
    }
  };

  const handleRevokeToken = async (tokenToRevoke) => {
    if (window.confirm(`Are you sure you want to revoke the token for ${tokenToRevoke.employeeName}? This action cannot be undone.`)) {
      setRevokeLoading(tokenToRevoke.token);
      try {
        await revokeEmployeeToken(tokenToRevoke.token);
        // Refresh admin data to show updated token status
        await refreshAdminData();
      } catch (error) {
        console.error('Error revoking token:', error);
        alert('Failed to revoke employee token. Please try again.');
      } finally {
        setRevokeLoading(null);
      }
    }
  };

  const handleDeleteToken = async (tokenToDelete) => {
    setConfirmModalData({
      title: '🗑️ Delete Employee Token',
      message: (
        <div>
          <p className="mb-3"><strong>Are you sure you want to permanently delete the token for {tokenToDelete.full_name || 'this employee'}?</strong></p>
          <div className="alert alert-warning mb-0">
            <i className="fas fa-exclamation-triangle me-2"></i>
            This action cannot be undone and will remove all records of this employee token.
          </div>
        </div>
      ),
      confirmText: 'Delete Token',
      confirmClass: 'btn-danger',
      onConfirm: async () => {
        setDeleteLoading(tokenToDelete.id);
        try {
          const currentShopId = shopId || shopOwnerData?.id;
          if (!currentShopId) {
            alert('Shop ID not found');
            return;
          }

          await apiRequest('/api/shops?endpoint=delete-token', {
            method: 'POST',
            body: JSON.stringify({
              shopId: currentShopId,
              tokenId: tokenToDelete.id
            })
          });
          
          await loadEmployees();
          alert('Token deleted successfully!');
        } catch (error) {
          console.error('Error deleting token:', error);
          alert('Failed to delete employee token. Please try again.');
        } finally {
          setDeleteLoading(null);
          setShowConfirmModal(false);
        }
      }
    });
    setShowConfirmModal(true);
  };

  const handleDeleteEmployee = async (employee) => {
    setConfirmModalData({
      title: '⚠️ PERMANENTLY DELETE EMPLOYEE',
      message: (
        <div>
          <p className="mb-3"><strong>Are you sure you want to PERMANENTLY DELETE {employee.full_name}?</strong></p>
          <div className="alert alert-danger">
            <p className="mb-2"><strong>This will:</strong></p>
            <ul className="mb-2">
              <li>Remove them from your shop permanently</li>
              <li>Delete all their access records</li>
              <li><strong>This action CANNOT be undone</strong></li>
            </ul>
          </div>
          <div className="alert alert-info mb-0">
            <i className="fas fa-info-circle me-2"></i>
            If you just want to temporarily disable access, use <strong>Deactivate</strong> instead.
          </div>
        </div>
      ),
      confirmText: 'Delete Permanently',
      confirmClass: 'btn-danger',
      onConfirm: async () => {
        setDeleteLoading(employee.user_id);
        try {
          const currentShopId = shopId || shopOwnerData?.id;
          if (!currentShopId) {
            alert('Shop ID not found');
            return;
          }

          await apiRequest('/api/shops?endpoint=delete-employee', {
            method: 'POST',
            body: JSON.stringify({
              shopId: currentShopId,
              userId: employee.user_id
            })
          });

          await loadEmployees();
          alert(`${employee.full_name} has been permanently deleted from your shop.`);
        } catch (error) {
          console.error('Error deleting employee:', error);
          alert('Failed to delete employee. Please try again.');
        } finally {
          setDeleteLoading(null);
          setShowConfirmModal(false);
        }
      }
    });
    setShowConfirmModal(true);
  };

  const handleDeactivateEmployee = async (employee) => {
    if (window.confirm(`Are you sure you want to deactivate ${employee.full_name}? They will no longer be able to access the shop.`)) {
      try {
        const currentShopId = shopId || shopOwnerData?.id;
        if (!currentShopId) {
          alert('Shop ID not found');
          return;
        }

        // Call API to remove employee from shop
        await apiRequest('/api/shops?endpoint=remove-employee', {
          method: 'POST',
          body: JSON.stringify({
            shopId: currentShopId,
            userId: employee.user_id
          })
        });

        // Reload employees list
        await loadEmployees();
        alert(`${employee.full_name} has been deactivated successfully.`);
      } catch (error) {
        console.error('Error deactivating employee:', error);
        alert('Failed to deactivate employee. Please try again.');
      }
    }
  };

  const handleActivateEmployee = async (employee) => {
    if (window.confirm(`Are you sure you want to activate ${employee.full_name}? They will be able to access the shop again.`)) {
      try {
        const currentShopId = shopId || shopOwnerData?.id;
        if (!currentShopId) {
          alert('Shop ID not found');
          return;
        }

        // Call API to activate employee
        await apiRequest('/api/shops?endpoint=activate-employee', {
          method: 'POST',
          body: JSON.stringify({
            shopId: currentShopId,
            userId: employee.user_id
          })
        });

        // Reload employees list
        await loadEmployees();
        alert(`${employee.full_name} has been activated successfully.`);
      } catch (error) {
        console.error('Error activating employee:', error);
        alert('Failed to activate employee. Please try again.');
      }
    }
  };

  const handleManagePermissions = (employee) => {
    setSelectedEmployee(employee);
    // Parse existing permissions or use defaults
    const existingPermissions = employee.permissions ? 
      (typeof employee.permissions === 'string' ? JSON.parse(employee.permissions) : employee.permissions) :
      {};
    setPermissions({
      view_bills: existingPermissions.view_bills || false,
      create_bills: existingPermissions.create_bills || false,
      edit_bills: existingPermissions.edit_bills || false,
      delete_bills: existingPermissions.delete_bills || false,
      view_customers: existingPermissions.view_customers || false,
      manage_customers: existingPermissions.manage_customers || false,
      view_reports: existingPermissions.view_reports || false,
      manage_inventory: existingPermissions.manage_inventory || false
    });
    setShowPermissionModal(true);
  };

  const handlePermissionChange = (permission) => {
    setPermissions(prev => ({
      ...prev,
      [permission]: !prev[permission]
    }));
  };

  const handleSavePermissions = async () => {
    try {
      const currentShopId = shopId || shopOwnerData?.id;
      if (!currentShopId) {
        alert('Shop ID not found');
        return;
      }

      await apiRequest('/api/shops?endpoint=update-permissions', {
        method: 'POST',
        body: JSON.stringify({
          shopId: currentShopId,
          userId: selectedEmployee.user_id,
          permissions: permissions
        })
      });

      setShowPermissionModal(false);
      await loadEmployees();
      alert('Permissions updated successfully!');
    } catch (error) {
      console.error('Error updating permissions:', error);
      alert('Failed to update permissions. Please try again.');
    }
  };

  // Load all bills for the shop
  const loadAllBills = async () => {
    const currentShopId = shopId || shopOwnerData?.id;
    if (!currentShopId) {
      console.log('No shopId available for loading bills');
      return;
    }
    
    setBillsLoading(true);
    try {
      console.log('Loading bills for shopId:', currentShopId);
      const bills = await getBillsByShop(currentShopId);
      // Sort bills by date (newest first)
      bills.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setAllBills(bills);
    } catch (error) {
      console.error('Error loading all bills:', error);
      setAllBills([]);
    } finally {
      setBillsLoading(false);
    }
  };

  // Load all customers for the shop
  const loadAllCustomers = async () => {
    const currentShopId = shopId || shopOwnerData?.id;
    if (!currentShopId) {
      console.log('No shopId available for loading customers');
      return;
    }
    
    setCustomersLoading(true);
    try {
      const customers = await getAllCustomers(currentShopId);
      // Sort customers by latest purchase date
      customers.sort((a, b) => new Date(b.lastPurchaseDate || 0) - new Date(a.lastPurchaseDate || 0));
      setAllCustomers(customers);
    } catch (error) {
      console.error('Error loading all customers:', error);
      setAllCustomers([]);
    } finally {
      setCustomersLoading(false);
    }
  };

  const loadEmployees = async () => {
    // Use shopOwnerData.id if shopId is not available
    const currentShopId = shopId || shopOwnerData?.id;
    
    if (!currentShopId) {
      console.log('No shopId available for loading employees');
      return;
    }
    
    setEmployeesLoading(true);
    try {
      console.log('Loading employees for shop:', currentShopId);
      const employeesData = await getShopEmployees(currentShopId);
      console.log('Loaded employees:', employeesData);
      setEmployees(employeesData.employees || []);
      setPendingTokens(employeesData.tokens || []);
      console.log('Loaded pending tokens:', employeesData.tokens);
    } catch (error) {
      console.error('Error loading employees:', error);
      setEmployees([]);
      setPendingTokens([]);
    } finally {
      setEmployeesLoading(false);
    }
  };

  // Recalculate customer stats
  const handleRecalculateStats = async () => {
    const currentShopId = shopId || shopOwnerData?.id;
    if (!currentShopId) {
      alert('Shop ID not found');
      return;
    }

    if (!window.confirm('This will recalculate purchase statistics for all customers based on their bills. Continue?')) {
      return;
    }

    setRecalculatingStats(true);
    try {
      const result = await recalculateCustomerStats(currentShopId);
      alert(`Successfully recalculated stats for ${result.recalculated} customers!`);
      // Reload customers to show updated data
      await loadAllCustomers();
    } catch (error) {
      console.error('Error recalculating stats:', error);
      alert('Failed to recalculate customer stats. Please try again.');
    } finally {
      setRecalculatingStats(false);
    }
  };

  // Toggle customer expansion and fetch bills
  const toggleCustomerExpansion = async (customerPhone) => {
    const currentShopId = shopId || shopOwnerData?.id;
    
    console.log('toggleCustomerExpansion called with:', { customerPhone, currentShopId });
    
    setExpandedCustomers(prev => {
      const newSet = new Set(prev);
      const isExpanding = !newSet.has(customerPhone);
      
      if (newSet.has(customerPhone)) {
        newSet.delete(customerPhone);
      } else {
        newSet.add(customerPhone);
        
        // Fetch bills if not already loaded
        if (isExpanding && !customerBills[customerPhone] && currentShopId) {
          console.log('Fetching bills for customer:', customerPhone);
          setLoadingCustomerBills(prev => ({ ...prev, [customerPhone]: true }));
          
          getBillsByCustomer(customerPhone, currentShopId)
            .then(bills => {
              console.log('Bills fetched for customer:', customerPhone, bills);
              setCustomerBills(prev => ({ ...prev, [customerPhone]: bills }));
              setLoadingCustomerBills(prev => ({ ...prev, [customerPhone]: false }));
            })
            .catch(error => {
              console.error('Error loading customer bills:', error);
              setCustomerBills(prev => ({ ...prev, [customerPhone]: [] }));
              setLoadingCustomerBills(prev => ({ ...prev, [customerPhone]: false }));
            });
        }
      }
      
      return newSet;
    });
  };

  // Show authentication verification
  if (!adminUser || !shopOwnerData) {
    return (
      <div className="container py-5">
        <div className="alert alert-warning text-center">
          <h4>Authentication Required</h4>
          <p>You need to be logged in as a shop owner to access the admin dashboard.</p>
          <Link to="/admin/login" className="btn btn-primary">
            Go to Admin Login
          </Link>
        </div>
      </div>
    );
  }

  const formatCurrency = (amount) => {
    const numAmount = parseFloat(amount) || 0;
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(numAmount);
  };

  if (loading) {
    return (
      <div className="container py-5">
        <div className="text-center">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="mt-2">Loading admin dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-light" style={{minHeight: 'calc(100vh - 75px)'}}>
      {/* Admin Header */}
      <nav className="navbar navbar-dark bg-dark shadow-sm">
        <div className="container">
          <span className="navbar-brand mb-0 h1">
            <i className="fas fa-shield-alt me-2"></i>
            {shopOwnerData?.shopName} - Admin Panel
          </span>
          <div className="d-flex align-items-center">
            <span className="text-light me-3">
              <i className="fas fa-user me-1"></i>
              {shopOwnerData?.ownerName || adminUser?.email}
            </span>
            <button 
              onClick={refreshAdminData}
              className="btn btn-outline-light btn-sm me-2"
              title="Refresh admin data"
            >
              <i className="fas fa-sync-alt"></i>
            </button>
            <button 
              onClick={adminLogout}
              className="btn btn-outline-light btn-sm"
            >
              <i className="fas fa-sign-out-alt me-1"></i>
              Logout
            </button>
          </div>
        </div>
      </nav>

      <div className="container py-4">
        {/* Welcome Section */}
        <div className="row mb-4">
          <div className="col">
            <div className="card bg-primary text-white">
              <div className="card-body">
                <div className="row align-items-center">
                  <div className="col-md-8">
                    <h4 className="mb-2">Welcome back, {shopOwnerData?.ownerName}!</h4>
                    <p className="mb-0 opacity-75">
                      Manage your shop operations and monitor business performance
                    </p>
                  </div>
                  <div className="col-md-4 text-end d-none d-md-block">
                    <i className="fas fa-crown fa-3x opacity-50"></i>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        {analytics && (
          <div className="row mb-4">
            <div className="col-md-3 mb-3">
              <div className="card h-100 border-0 shadow-sm">
                <div className="card-body text-center">
                  <div className="text-primary mb-2">
                    <i className="fas fa-rupee-sign fa-2x"></i>
                  </div>
                  <h5 className="text-success mb-1">{formatCurrency(analytics.totalRevenue)}</h5>
                  <small className="text-muted">Total Revenue</small>
                </div>
              </div>
            </div>
            <div className="col-md-3 mb-3">
              <div className="card h-100 border-0 shadow-sm">
                <div className="card-body text-center">
                  <div className="text-warning mb-2">
                    <i className="fas fa-weight fa-2x"></i>
                  </div>
                  <h5 className="text-warning mb-1">{analytics.totalWeight.toFixed(2)}g</h5>
                  <small className="text-muted">Total Gold Sold</small>
                </div>
              </div>
            </div>
            <div className="col-md-3 mb-3">
              <div className="card h-100 border-0 shadow-sm">
                <div className="card-body text-center">
                  <div className="text-info mb-2">
                    <i className="fas fa-receipt fa-2x"></i>
                  </div>
                  <h5 className="text-info mb-1">{analytics.totalBills}</h5>
                  <small className="text-muted">Total Bills</small>
                  <div className="mt-2">
                    <button 
                      className="btn btn-sm btn-outline-info me-1"
                      onClick={() => navigate('/new-bill')}
                    >
                      <i className="fas fa-plus me-1"></i>New Bill
                    </button>
                    <button 
                      className="btn btn-sm btn-outline-secondary"
                      onClick={() => setActiveTab('allbills')}
                    >
                      <i className="fas fa-eye me-1"></i>View All
                    </button>
                  </div>
                </div>
              </div>
            </div>
            <div className="col-md-3 mb-3">
              <div className="card h-100 border-0 shadow-sm">
                <div className="card-body text-center">
                  <div className="text-purple mb-2">
                    <i className="fas fa-users fa-2x"></i>
                  </div>
                  <h5 className="text-purple mb-1">{analytics.totalCustomers}</h5>
                  <small className="text-muted">Total Customers</small>
                  <div className="mt-2">
                    <button 
                      className="btn btn-sm btn-outline-purple me-1"
                      onClick={() => navigate('/customers')}
                    >
                      <i className="fas fa-user-plus me-1"></i>New Customer
                    </button>
                    <button 
                      className="btn btn-sm btn-outline-secondary"
                      onClick={() => setActiveTab('allcustomers')}
                    >
                      <i className="fas fa-eye me-1"></i>View All
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab Navigation */}
        <ul className="nav nav-tabs mb-4" role="tablist">
          <li className="nav-item" role="presentation">
            <button 
              className={`nav-link ${activeTab === 'overview' ? 'active' : ''}`}
              onClick={() => setActiveTab('overview')}
            >
              <i className="fas fa-chart-bar me-2"></i>Overview
            </button>
          </li>
          <li className="nav-item" role="presentation">
            <button 
              className={`nav-link ${activeTab === 'employees' ? 'active' : ''}`}
              onClick={() => setActiveTab('employees')}
            >
              <i className="fas fa-users me-2"></i>Employee Management
            </button>
          </li>
          <li className="nav-item" role="presentation">
            <button 
              className={`nav-link ${activeTab === 'allbills' ? 'active' : ''}`}
              onClick={() => setActiveTab('allbills')}
            >
              <i className="fas fa-file-invoice-dollar me-2"></i>All Bills
            </button>
          </li>
          <li className="nav-item" role="presentation">
            <button 
              className={`nav-link ${activeTab === 'allcustomers' ? 'active' : ''}`}
              onClick={() => setActiveTab('allcustomers')}
            >
              <i className="fas fa-address-book me-2"></i>All Customers
            </button>
          </li>
          <li className="nav-item" role="presentation">
            <button 
              className={`nav-link ${activeTab === 'goldrates' ? 'active' : ''}`}
              onClick={() => setActiveTab('goldrates')}
            >
              <i className="fas fa-coins me-2"></i>Gold Rates
            </button>
          </li>
          <li className="nav-item" role="presentation">
            <button 
              className={`nav-link ${activeTab === 'settings' ? 'active' : ''}`}
              onClick={() => setActiveTab('settings')}
            >
              <i className="fas fa-cog me-2"></i>Shop Settings
            </button>
          </li>
        </ul>

        {/* Tab Content */}
        <div className="tab-content">
          {/* Overview Tab */}
          {activeTab === 'overview' && analytics && (
            <div className="row">
              <div className="col-md-8">
                <div className="card">
                  <div className="card-header">
                    <h5 className="mb-0">
                      <i className="fas fa-clock me-2"></i>Recent Bills
                    </h5>
                  </div>
                  <div className="card-body">
                    {analytics.recentBills.length > 0 ? (
                      <div className="table-responsive">
                        <table className="table table-hover">
                          <thead>
                            <tr>
                              <th>Bill #</th>
                              <th>Customer</th>
                              <th>Amount</th>
                              <th>Date</th>
                            </tr>
                          </thead>
                          <tbody>
                            {analytics.recentBills.map((bill) => (
                              <tr key={bill.id}>
                                <td>
                                  <strong>{bill.billNumber}</strong>
                                </td>
                                <td>{bill.customerName}</td>
                                <td className="text-success">
                                  {formatCurrency(bill.totalPrice)}
                                </td>
                                <td>
                                  {bill.createdAt?.toDate?.()?.toLocaleDateString('en-IN') || 
                                   new Date(bill.date).toLocaleDateString('en-IN')}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="text-center py-4">
                        <i className="fas fa-receipt text-muted fa-3x mb-3"></i>
                        <h6 className="text-muted">No recent bills</h6>
                      </div>
                    )}
                  </div>
                </div>
              </div>
              <div className="col-md-4">
                <div className="card mb-3">
                  <div className="card-header">
                    <h6 className="mb-0">
                      <i className="fas fa-chart-line me-2"></i>Weekly Performance
                    </h6>
                  </div>
                  <div className="card-body text-center">
                    <h4 className="text-success">{formatCurrency(analytics.weeklyRevenue)}</h4>
                    <p className="text-muted small mb-0">Revenue (Last 7 days)</p>
                  </div>
                </div>
                
                <div className="card">
                  <div className="card-header">
                    <h6 className="mb-0">
                      <i className="fas fa-users me-2"></i>Employee Management
                    </h6>
                  </div>
                  <div className="card-body text-center">
                    <h4 className="text-info">{analytics.activeEmployees}</h4>
                    <p className="text-muted small mb-0">Currently Active</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Employee Management Tab */}
          {activeTab === 'employees' && (
            <div className="row">
              {/* Combined Employee Management Section */}
              <div className="col-12">
                <div className="card">
                  <div className="card-header d-flex justify-content-between align-items-center">
                    <h5 className="mb-0">
                      <i className="fas fa-users me-2"></i>
                      Employee Management
                    </h5>
                    <Link to="/admin/create-employee" className="btn btn-primary btn-sm">
                      <i className="fas fa-plus me-1"></i>Create Token
                    </Link>
                  </div>
                  <div className="card-body">
                    {employeesLoading ? (
                      <div className="text-center py-4">
                        <div className="spinner-border text-primary" role="status">
                          <span className="visually-hidden">Loading...</span>
                        </div>
                        <p className="text-muted mt-2">Loading employees...</p>
                      </div>
                    ) : (
                      <>
                        {/* Active Employees Section */}
                        {employees.filter(e => e.is_active === 1).length > 0 && (
                          <>
                            <h6 className="mb-3">
                              <i className="fas fa-check-circle text-success me-2"></i>
                              Active Employees ({employees.filter(e => e.is_active === 1).length})
                            </h6>
                            <div className="table-responsive mb-4">
                              <table className="table table-hover">
                                <thead className="table-light">
                                  <tr>
                                    <th>Name</th>
                                    <th>Email</th>
                                    <th>Phone</th>
                                    <th>Role</th>
                                    <th>Joined Date</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {employees.filter(e => e.is_active === 1).map((employee) => (
                                    <tr key={employee.user_id}>
                                      <td>
                                        <div className="d-flex align-items-center">
                                          <div className="bg-success text-white rounded-circle d-flex align-items-center justify-content-center me-2" 
                                               style={{width: '35px', height: '35px'}}>
                                            <i className="fas fa-user"></i>
                                          </div>
                                          <strong>{employee.full_name}</strong>
                                        </div>
                                      </td>
                                      <td>{employee.email}</td>
                                      <td>{employee.phone_number || '-'}</td>
                                      <td>
                                        <span className="badge bg-info">
                                          {employee.role}
                                        </span>
                                      </td>
                                      <td className="small">
                                        {employee.joined_at ? new Date(employee.joined_at).toLocaleDateString('en-IN', {
                                          year: 'numeric',
                                          month: 'short',
                                          day: 'numeric'
                                        }) : 'N/A'}
                                      </td>
                                      <td>
                                        <span className="badge bg-success">
                                          <i className="fas fa-check-circle me-1"></i>Active
                                        </span>
                                      </td>
                                      <td>
                                        <div className="btn-group" role="group">
                                          <button 
                                            className="btn btn-sm btn-warning"
                                            onClick={() => handleManagePermissions(employee)}
                                            title="Manage permissions"
                                          >
                                            <i className="fas fa-shield-alt me-1"></i>
                                            Permissions
                                          </button>
                                          <button 
                                            className="btn btn-sm btn-secondary"
                                            onClick={() => handleDeactivateEmployee(employee)}
                                            title="Deactivate employee"
                                          >
                                            <i className="fas fa-user-slash me-1"></i>
                                            Deactivate
                                          </button>
                                          <button 
                                            className="btn btn-sm btn-danger"
                                            onClick={() => handleDeleteEmployee(employee)}
                                            disabled={deleteLoading === employee.user_id}
                                            title="Permanently delete employee"
                                          >
                                            {deleteLoading === employee.user_id ? (
                                              <i className="fas fa-spinner fa-spin"></i>
                                            ) : (
                                              <>
                                                <i className="fas fa-trash me-1"></i>
                                                Delete
                                              </>
                                            )}
                                          </button>
                                        </div>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </>
                        )}

                        {/* Inactive Employees Section */}
                        {employees.filter(e => e.is_active === 0).length > 0 && (
                          <>
                            <h6 className="mb-3 mt-4">
                              <i className="fas fa-ban text-danger me-2"></i>
                              Inactive Employees ({employees.filter(e => e.is_active === 0).length})
                            </h6>
                            <div className="table-responsive mb-4">
                              <table className="table table-hover">
                                <thead className="table-light">
                                  <tr>
                                    <th>Name</th>
                                    <th>Email</th>
                                    <th>Phone</th>
                                    <th>Role</th>
                                    <th>Joined Date</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {employees.filter(e => e.is_active === 0).map((employee) => (
                                    <tr key={employee.user_id} className="table-secondary">
                                      <td>
                                        <div className="d-flex align-items-center">
                                          <div className="bg-secondary text-white rounded-circle d-flex align-items-center justify-content-center me-2" 
                                               style={{width: '35px', height: '35px'}}>
                                            <i className="fas fa-user-slash"></i>
                                          </div>
                                          <span className="text-muted">{employee.full_name}</span>
                                        </div>
                                      </td>
                                      <td className="text-muted">{employee.email}</td>
                                      <td className="text-muted">{employee.phone_number || '-'}</td>
                                      <td>
                                        <span className="badge bg-secondary">
                                          {employee.role}
                                        </span>
                                      </td>
                                      <td className="small text-muted">
                                        {employee.joined_at ? new Date(employee.joined_at).toLocaleDateString('en-IN', {
                                          year: 'numeric',
                                          month: 'short',
                                          day: 'numeric'
                                        }) : 'N/A'}
                                      </td>
                                      <td>
                                        <span className="badge bg-danger">
                                          <i className="fas fa-ban me-1"></i>Inactive
                                        </span>
                                      </td>
                                      <td>
                                        <div className="btn-group" role="group">
                                          <button 
                                            className="btn btn-sm btn-success"
                                            onClick={() => handleActivateEmployee(employee)}
                                            title="Reactivate employee"
                                          >
                                            <i className="fas fa-user-check me-1"></i>
                                            Activate
                                          </button>
                                          <button 
                                            className="btn btn-sm btn-danger"
                                            onClick={() => handleDeleteEmployee(employee)}
                                            disabled={deleteLoading === employee.user_id}
                                            title="Permanently delete employee"
                                          >
                                            {deleteLoading === employee.user_id ? (
                                              <i className="fas fa-spinner fa-spin"></i>
                                            ) : (
                                              <>
                                                <i className="fas fa-trash me-1"></i>
                                                Delete
                                              </>
                                            )}
                                          </button>
                                        </div>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </>
                        )}

                        {/* Pending Employee Tokens Section */}
                        {pendingTokens.filter(t => t.status === 'pending').length > 0 && (
                          <>
                            <h6 className="mb-3 mt-4">
                              <i className="fas fa-hourglass-half text-warning me-2"></i>
                              Pending Employee Tokens ({pendingTokens.filter(t => t.status === 'pending').length})
                            </h6>
                            <p className="text-muted small mb-3">
                              These are employee tokens created by the owner but not yet used by employees to register.
                            </p>
                            <div className="table-responsive mb-4">
                              <table className="table table-hover">
                                <thead className="table-light">
                                  <tr>
                                    <th>Token</th>
                                    <th>Employee Name</th>
                                    <th>Email</th>
                                    <th>Status</th>
                                    <th>Created Date</th>
                                    <th>Expires</th>
                                    <th>Actions</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {pendingTokens.filter(t => t.status === 'pending').map((token) => (
                                    <tr key={token.id} className="table-warning">
                                      <td>
                                        <code className="bg-light px-2 py-1 rounded small" style={{fontSize: '0.75rem'}}>
                                          {token.token?.substring(0, 16)}...
                                        </code>
                                      </td>
                                      <td>
                                        <div className="d-flex align-items-center">
                                          <div className="bg-warning text-dark rounded-circle d-flex align-items-center justify-content-center me-2" 
                                               style={{width: '35px', height: '35px'}}>
                                            <i className="fas fa-user-clock"></i>
                                          </div>
                                          <strong>{token.full_name}</strong>
                                        </div>
                                      </td>
                                      <td>{token.email || 'Not provided'}</td>
                                      <td>
                                        <span className="badge bg-warning text-dark">
                                          <i className="fas fa-hourglass-half me-1"></i>Pending Registration
                                        </span>
                                      </td>
                                      <td className="small">
                                        {token.joined_at ? new Date(token.joined_at).toLocaleDateString('en-IN', {
                                          year: 'numeric',
                                          month: 'short',
                                          day: 'numeric'
                                        }) : 'N/A'}
                                      </td>
                                      <td className="small">
                                        {token.expires_at ? new Date(token.expires_at).toLocaleDateString('en-IN', {
                                          year: 'numeric',
                                          month: 'short',
                                          day: 'numeric'
                                        }) : 'N/A'}
                                      </td>
                                      <td>
                                        <button 
                                          className="btn btn-sm btn-outline-danger"
                                          onClick={() => handleDeleteToken(token)}
                                          disabled={deleteLoading === token.id}
                                          title="Delete unused token"
                                        >
                                          {deleteLoading === token.id ? (
                                            <i className="fas fa-spinner fa-spin me-1"></i>
                                          ) : (
                                            <i className="fas fa-trash me-1"></i>
                                          )}
                                          Delete
                                        </button>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </>
                        )}

                        {/* Used/Expired Tokens Section */}
                        {pendingTokens.filter(t => t.status === 'used' || t.status === 'expired').length > 0 && (
                          <>
                            <h6 className="mb-3 mt-4">
                              <i className="fas fa-archive text-secondary me-2"></i>
                              Token History ({pendingTokens.filter(t => t.status === 'used' || t.status === 'expired').length})
                            </h6>
                            <div className="table-responsive mb-4">
                              <table className="table table-hover table-sm">
                                <thead className="table-light">
                                  <tr>
                                    <th>Employee Name</th>
                                    <th>Email</th>
                                    <th>Status</th>
                                    <th>Created</th>
                                    <th>Expires</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {pendingTokens.filter(t => t.status === 'used' || t.status === 'expired').map((token) => (
                                    <tr key={token.id} className="text-muted">
                                      <td>{token.full_name}</td>
                                      <td className="small">{token.email || 'N/A'}</td>
                                      <td>
                                        {token.status === 'used' ? (
                                          <span className="badge bg-success">
                                            <i className="fas fa-check me-1"></i>Used
                                          </span>
                                        ) : (
                                          <span className="badge bg-danger">
                                            <i className="fas fa-times me-1"></i>Expired
                                          </span>
                                        )}
                                      </td>
                                      <td className="small">
                                        {token.joined_at ? new Date(token.joined_at).toLocaleDateString('en-IN') : 'N/A'}
                                      </td>
                                      <td className="small">
                                        {token.expires_at ? new Date(token.expires_at).toLocaleDateString('en-IN') : 'N/A'}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </>
                        )}

                        {employees.length === 0 && pendingTokens.length === 0 && (
                          <div className="text-center py-5">
                            <i className="fas fa-users text-muted fa-3x mb-3"></i>
                            <h6 className="text-muted">No employees yet</h6>
                            <p className="text-muted small">Create an employee token to invite staff members.</p>
                          </div>
                        )}

                        {/* OLD Pending Tokens Section - Keep for backward compatibility */}
                        {shopOwnerData?.employeeTokens?.length > 0 && (
                          <>
                            <h6 className="mb-3 mt-4">
                              <i className="fas fa-clock text-warning me-2"></i>
                              Pending Invitations ({shopOwnerData.employeeTokens.filter(t => !t.is_used && t.status !== 'used').length})
                            </h6>
                            <div className="table-responsive">
                              <table className="table">
                                <thead className="table-light">
                                  <tr>
                                    <th>Token</th>
                                    <th>Employee Name</th>
                                    <th>Email</th>
                                    <th>Status</th>
                                    <th>Created</th>
                                    <th>Expires</th>
                                    <th>Actions</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {shopOwnerData.employeeTokens.map((token, index) => (
                                    <tr key={index}>
                                      <td>
                                        <code className="bg-light px-2 py-1 rounded small">
                                          {token.token?.substring(0, 12)}...
                                        </code>
                                      </td>
                                      <td>{token.employee_name || token.employeeName}</td>
                                      <td className="small">{token.employee_email || 'N/A'}</td>
                                      <td>
                                        {token.status === 'used' || token.is_used ? (
                                          <span className="badge bg-success">
                                            <i className="fas fa-check me-1"></i>Used
                                          </span>
                                        ) : token.status === 'expired' ? (
                                          <span className="badge bg-danger">
                                            <i className="fas fa-clock me-1"></i>Expired
                                          </span>
                                        ) : (
                                          <span className="badge bg-warning">
                                            <i className="fas fa-hourglass-half me-1"></i>Pending
                                          </span>
                                        )}
                                      </td>
                                      <td className="small">
                                        {token.created_at ? new Date(token.created_at).toLocaleDateString('en-IN') : 
                                         token.createdAt?.toDate?.()?.toLocaleDateString('en-IN') || 'N/A'}
                                      </td>
                                      <td className="small">
                                        {token.expires_at ? new Date(token.expires_at).toLocaleDateString('en-IN') : 'N/A'}
                                      </td>
                                      <td>
                                        <div className="d-flex gap-1">
                                          {(!token.is_used && token.status !== 'used') && (
                                            <button 
                                              className="btn btn-danger btn-sm"
                                              onClick={() => handleDeleteToken(token)}
                                              disabled={deleteLoading === token.token}
                                              title="Delete unused token"
                                            >
                                              {deleteLoading === token.token ? (
                                                <i className="fas fa-spinner fa-spin"></i>
                                              ) : (
                                                <i className="fas fa-trash"></i>
                                              )}
                                            </button>
                                          )}
                                        </div>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </>
                        )}

                        {/* Empty State */}
                        {employees.length === 0 && (!shopOwnerData?.employeeTokens || shopOwnerData.employeeTokens.length === 0) && (
                          <div className="text-center py-5">
                            <i className="fas fa-users-slash text-muted fa-3x mb-3"></i>
                            <h6 className="text-muted">No employees yet</h6>
                            <p className="text-muted mb-3">Create tokens to invite employees to your shop</p>
                            <Link to="/admin/create-employee" className="btn btn-primary">
                              <i className="fas fa-plus me-2"></i>Create First Token
                            </Link>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* All Bills Tab */}
          {activeTab === 'allbills' && (
            <div className="row">
              <div className="col-md-12">
                <div className="card">
                  <div className="card-header d-flex justify-content-between align-items-center">
                    <h5 className="mb-0">
                      <i className="fas fa-file-invoice-dollar me-2"></i>All Bills
                    </h5>
                    <button 
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={loadAllBills}
                      disabled={billsLoading}
                    >
                      {billsLoading ? (
                        <i className="fas fa-spinner fa-spin me-1"></i>
                      ) : (
                        <i className="fas fa-sync me-1"></i>
                      )}
                      Refresh
                    </button>
                  </div>
                  <div className="card-body">
                    {billsLoading ? (
                      <div className="text-center py-4">
                        <div className="spinner-border text-primary" role="status">
                          <span className="visually-hidden">Loading bills...</span>
                        </div>
                        <p className="mt-2">Loading all bills...</p>
                      </div>
                    ) : allBills.length > 0 ? (
                      <div className="table-responsive">
                        <table className="table table-hover">
                          <thead>
                            <tr>
                              <th>Bill No</th>
                              <th>Customer</th>
                              <th>Phone</th>
                              <th>Items</th>
                              <th>Total Amount</th>
                              <th>Date</th>
                              <th>Employee</th>
                              <th>Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {allBills.map((bill, index) => {
                              // Handle different date formats (both camelCase and snake_case)
                              let billDate;
                              const dateValue = bill.createdAt || bill.created_at;
                              if (dateValue) {
                                billDate = dateValue.toDate ? dateValue.toDate() : new Date(dateValue);
                              } else {
                                billDate = new Date();
                              }
                              
                              // Handle total amount - check multiple possible property names (both camelCase and snake_case)
                              const totalAmount = bill.totalPrice || bill.totalAmount || bill.total || 
                                                 bill.total_amount || bill.final_amount || 0;
                              
                              return (
                              <tr key={bill.id || index}>
                                <td>
                                  <strong className="text-primary">#{bill.billNumber || bill.bill_number || `BILL-${index + 1}`}</strong>
                                </td>
                                <td>{bill.customerName || bill.customer_name || bill.customer?.name || 'N/A'}</td>
                                <td>{bill.customerPhone || bill.customer_phone || bill.customer?.phone || 'N/A'}</td>
                                <td>
                                  <span className="badge bg-info">
                                    {(bill.items?.length || bill.goldItems?.length || bill.itemCount || 0)} items
                                  </span>
                                </td>
                                <td>
                                  <strong className="text-success">
                                    {formatCurrency(totalAmount)}
                                  </strong>
                                </td>
                                <td>
                                  {billDate.toLocaleDateString('en-IN')}
                                  <br />
                                  <small className="text-muted">
                                    {billDate.toLocaleTimeString('en-IN', { 
                                      hour: '2-digit', 
                                      minute: '2-digit' 
                                    })}
                                  </small>
                                </td>
                                <td>
                                  <span className="badge bg-secondary">
                                    {bill.employeeName || bill.employee_name || bill.created_by_name || bill.createdBy || 'Owner'}
                                  </span>
                                </td>
                                <td>
                                  <Link 
                                    to={`/receipt/${bill.id}`}
                                    className="btn btn-outline-primary btn-sm"
                                    title="View Receipt"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <i className="fas fa-receipt"></i>
                                  </Link>
                                </td>
                              </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="text-center py-4">
                        <i className="fas fa-file-invoice text-muted fa-3x mb-3"></i>
                        <h6 className="text-muted">No bills found</h6>
                        <p className="text-muted">No bills have been created yet</p>
                        <button 
                          type="button"
                          className="btn btn-primary"
                          onClick={loadAllBills}
                        >
                          <i className="fas fa-sync me-1"></i>Refresh
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* All Customers Tab */}
          {activeTab === 'allcustomers' && (
            <div className="row">
              <div className="col-md-12">
                <div className="card">
                  <div className="card-header d-flex justify-content-between align-items-center">
                    <h5 className="mb-0">
                      <i className="fas fa-address-book me-2"></i>All Customers
                    </h5>
                    <div>
                      <button 
                        type="button"
                        className="btn btn-warning btn-sm me-2"
                        onClick={handleRecalculateStats}
                        disabled={recalculatingStats || customersLoading}
                        title="Recalculate purchase statistics for all customers"
                      >
                        {recalculatingStats ? (
                          <>
                            <i className="fas fa-spinner fa-spin me-1"></i>
                            Calculating...
                          </>
                        ) : (
                          <>
                            <i className="fas fa-calculator me-1"></i>
                            Recalculate Stats
                          </>
                        )}
                      </button>
                      <button 
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={loadAllCustomers}
                        disabled={customersLoading || recalculatingStats}
                      >
                        {customersLoading ? (
                          <i className="fas fa-spinner fa-spin me-1"></i>
                        ) : (
                          <i className="fas fa-sync me-1"></i>
                        )}
                        Refresh
                      </button>
                    </div>
                  </div>
                  <div className="card-body">
                    {customersLoading ? (
                      <div className="text-center py-4">
                        <div className="spinner-border text-primary" role="status">
                          <span className="visually-hidden">Loading customers...</span>
                        </div>
                        <p className="mt-2">Loading all customers...</p>
                      </div>
                    ) : allCustomers.length > 0 ? (
                      <div className="table-responsive">
                        <table className="table table-hover">
                          <thead>
                            <tr>
                              <th width="40"></th>
                              <th>Customer Name</th>
                              <th>Phone</th>
                              <th>Total Purchases</th>
                              <th>Total Amount</th>
                              <th>Total Weight</th>
                              <th>Last Purchase</th>
                              <th>Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {allCustomers.map((customer, index) => {
                              // Handle different date formats for last purchase (both camelCase and snake_case)
                              let lastPurchaseDate = null;
                              const dateValue = customer.lastPurchaseDate || customer.last_purchase_date;
                              if (dateValue) {
                                lastPurchaseDate = dateValue.toDate ? 
                                  dateValue.toDate() : 
                                  new Date(dateValue);
                              }
                              
                              const customerPhone = customer.phone || customer.phoneNumber || customer.phone_number || customer.id;
                              const customerName = customer.name || customer.full_name || 'N/A';
                              const isExpanded = customerPhone && expandedCustomers.has(customerPhone);
                              
                              // Skip rendering if no phone number
                              if (!customerPhone) {
                                console.warn('Customer has no phone number:', customer);
                                return null;
                              }
                              
                              return (
                                <React.Fragment key={customerPhone || index}>
                                  <tr>
                                    <td>
                                      <button 
                                        className="btn btn-sm btn-outline-secondary"
                                        onClick={(e) => {
                                          e.preventDefault();
                                          e.stopPropagation();
                                          toggleCustomerExpansion(customerPhone);
                                        }}
                                        title={isExpanded ? 'Collapse Details' : 'Expand Details'}
                                        type="button"
                                      >
                                        <i className={`fas fa-chevron-${isExpanded ? 'up' : 'down'}`}></i>
                                      </button>
                                    </td>
                                    <td>
                                      <Link 
                                        to={`/customer-history/${customerPhone}`}
                                        className="text-decoration-none customer-name-link"
                                        title="View Customer History"
                                      >
                                        <strong className="text-primary">
                                          <i className="fas fa-user me-1"></i>
                                          {customerName}
                                        </strong>
                                      </Link>
                                    </td>
                                    <td>
                                      <span className="text-primary">{customerPhone || 'N/A'}</span>
                                    </td>
                                    <td>
                                      <span className="badge bg-info">
                                        {customer.totalPurchases || customer.total_purchases || customer.purchaseCount || customer.visit_count || 0} bills
                                      </span>
                                    </td>
                                    <td>
                                      <strong className="text-success">
                                        {formatCurrency(customer.totalAmount || customer.total_purchases || customer.totalSpent || customer.total_spent || 0)}
                                      </strong>
                                    </td>
                                    <td>
                                      <span className="text-warning">
                                        <i className="fas fa-weight-hanging me-1"></i>
                                        {parseFloat(customer.totalWeight || customer.total_weight_grams || customer.totalGoldWeight || customer.total_gold_weight || 0).toFixed(2)}g
                                      </span>
                                    </td>
                                    <td>
                                      {lastPurchaseDate ? (
                                        <>
                                          {lastPurchaseDate.toLocaleDateString('en-IN')}
                                          <br />
                                          <small className="text-muted">
                                            {lastPurchaseDate.toLocaleTimeString('en-IN', {
                                              hour: '2-digit',
                                              minute: '2-digit'
                                            })}
                                          </small>
                                        </>
                                      ) : (
                                        <span className="text-muted">Never</span>
                                      )}
                                    </td>
                                    <td>
                                      <Link 
                                        to={`/customer-history/${customerPhone}`}
                                        className="btn btn-outline-primary btn-sm me-1"
                                        title="View Customer History"
                                      >
                                        <i className="fas fa-history"></i>
                                      </Link>
                                      <button 
                                        className="btn btn-outline-info btn-sm"
                                        onClick={(e) => {
                                          e.preventDefault();
                                          e.stopPropagation();
                                          toggleCustomerExpansion(customerPhone);
                                        }}
                                        title="Toggle Bills View"
                                        type="button"
                                      >
                                        <i className="fas fa-list"></i>
                                      </button>
                                    </td>
                                  </tr>
                                  
                                  {/* Expanded bill details row */}
                                  {isExpanded && (
                                    <tr>
                                      <td colSpan="8" className="bg-light">
                                        <div className="p-3">
                                          <h6 className="text-primary mb-3">
                                            <i className="fas fa-receipt me-2"></i>
                                            Bill History for {customerName}
                                          </h6>
                                          
                                          {loadingCustomerBills[customerPhone] ? (
                                            <div className="text-center py-3">
                                              <div className="spinner-border spinner-border-sm text-primary" role="status">
                                                <span className="visually-hidden">Loading...</span>
                                              </div>
                                              <p className="mt-2 mb-0 text-muted">Loading bills...</p>
                                            </div>
                                          ) : customerBills[customerPhone] && customerBills[customerPhone].length > 0 ? (
                                            <div className="table-responsive">
                                              <table className="table table-sm table-striped">
                                                <thead className="table-dark">
                                                  <tr>
                                                    <th>Bill No</th>
                                                    <th>Date & Time</th>
                                                    <th>Items</th>
                                                    <th>Weight</th>
                                                    <th>Amount</th>
                                                    <th>Employee</th>
                                                    <th>Action</th>
                                                  </tr>
                                                </thead>
                                                <tbody>
                                                  {customerBills[customerPhone].map((bill, billIndex) => {
                                                    // Handle date formats
                                                    let billDate;
                                                    const dateValue = bill.createdAt || bill.created_at || bill.bill_date;
                                                    if (dateValue) {
                                                      billDate = dateValue.toDate ? dateValue.toDate() : new Date(dateValue);
                                                    } else {
                                                      billDate = new Date();
                                                    }
                                                    
                                                    const billWeight = (bill.items || bill.goldItems || []).reduce((sum, item) => {
                                                      return sum + (parseFloat(item.weight || item.gross_weight || item.weight_grams) || 0);
                                                    }, 0);
                                                    
                                                    return (
                                                      <tr key={bill.id || billIndex}>
                                                        <td>
                                                          <strong className="text-primary">#{bill.billNumber || bill.bill_number || `BILL-${billIndex + 1}`}</strong>
                                                        </td>
                                                        <td>
                                                          <div>
                                                            {billDate.toLocaleDateString('en-IN')}
                                                            <br />
                                                            <small className="text-muted">
                                                              {billDate.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                                                            </small>
                                                          </div>
                                                        </td>
                                                        <td>
                                                          <span className="badge bg-secondary">
                                                            {(bill.items || bill.goldItems || []).length} items
                                                          </span>
                                                          <div className="mt-1">
                                                            {(bill.items || bill.goldItems || []).map((item, itemIndex) => (
                                                              <small key={itemIndex} className="d-block text-muted">
                                                                {item.itemName || item.item_name || 'Item'} ({item.purity || item.gold_type})
                                                              </small>
                                                            ))}
                                                          </div>
                                                        </td>
                                                        <td>
                                                          <span className="text-warning">
                                                            <i className="fas fa-weight-hanging me-1"></i>
                                                            {billWeight.toFixed(2)}g
                                                          </span>
                                                        </td>
                                                        <td>
                                                          <strong className="text-success">
                                                            {formatCurrency(bill.totalPrice || bill.totalAmount || bill.total || bill.total_amount || bill.final_amount || 0)}
                                                          </strong>
                                                        </td>
                                                        <td>
                                                          <span className="badge bg-info">
                                                            {bill.employeeName || bill.employee_name || bill.created_by_name || bill.createdBy || 'Owner'}
                                                          </span>
                                                        </td>
                                                        <td>
                                                          <Link 
                                                            to={`/receipt/${bill.id}`}
                                                            className="btn btn-outline-primary btn-xs"
                                                            title="View Receipt"
                                                          >
                                                            <i className="fas fa-eye"></i>
                                                          </Link>
                                                        </td>
                                                      </tr>
                                                    );
                                                  })}
                                                </tbody>
                                              </table>
                                            </div>
                                          ) : (
                                            <div className="text-center py-3">
                                              <i className="fas fa-receipt text-muted fa-2x mb-2"></i>
                                              <p className="text-muted mb-0">No bills found for this customer</p>
                                            </div>
                                          )}
                                        </div>
                                      </td>
                                    </tr>
                                  )}
                                </React.Fragment>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="text-center py-4">
                        <i className="fas fa-users text-muted fa-3x mb-3"></i>
                        <h6 className="text-muted">No customers found</h6>
                        <p className="text-muted">No customers have been registered yet</p>
                        <button 
                          type="button"
                          className="btn btn-primary"
                          onClick={loadAllCustomers}
                        >
                          <i className="fas fa-sync me-1"></i>Refresh
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Gold Rates Tab */}
          {activeTab === 'goldrates' && (
            <div className="row">
              <div className="col-md-12">
                <div className="card">
                  <div className="card-header">
                    <h5 className="mb-0">
                      <i className="fas fa-coins me-2"></i>Gold Rates Management
                    </h5>
                  </div>
                  <div className="card-body">
                    <AdminGoldRates />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Settings Tab */}
          {activeTab === 'settings' && (
            <div className="row">
              <div className="col-md-8">
                <div className="card">
                  <div className="card-header d-flex justify-content-between align-items-center">
                    <h5 className="mb-0">Shop Information</h5>
                    {!isEditingShop ? (
                      <button 
                        className="btn btn-outline-primary btn-sm"
                        onClick={handleEditShop}
                      >
                        <i className="fas fa-edit me-1"></i>Edit
                      </button>
                    ) : (
                      <div>
                        <button 
                          className="btn btn-success btn-sm me-2"
                          onClick={handleUpdateShop}
                          disabled={updateLoading}
                        >
                          {updateLoading ? (
                            <i className="fas fa-spinner fa-spin me-1"></i>
                          ) : (
                            <i className="fas fa-save me-1"></i>
                          )}
                          Save
                        </button>
                        <button 
                          className="btn btn-secondary btn-sm"
                          onClick={handleCancelEdit}
                          disabled={updateLoading}
                        >
                          <i className="fas fa-times me-1"></i>Cancel
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="card-body">
                    {!isEditingShop ? (
                      // Display Mode
                      <>
                        <div className="row mb-3">
                          <div className="col-sm-4">
                            <strong>Shop Name:</strong>
                          </div>
                          <div className="col-sm-8">
                            {shopOwnerData?.shop_name || shopOwnerData?.name || 'Not provided'}
                          </div>
                        </div>
                        <div className="row mb-3">
                          <div className="col-sm-4">
                            <strong>Owner Name:</strong>
                          </div>
                          <div className="col-sm-8">
                            {shopOwnerData?.owner_name || adminUser?.full_name || adminUser?.fullName || 'Not provided'}
                          </div>
                        </div>
                        <div className="row mb-3">
                          <div className="col-sm-4">
                            <strong>Email:</strong>
                          </div>
                          <div className="col-sm-8">
                            {shopOwnerData?.shop_email || shopOwnerData?.email || 'Not provided'}
                          </div>
                        </div>
                        <div className="row mb-3">
                          <div className="col-sm-4">
                            <strong>Phone:</strong>
                          </div>
                          <div className="col-sm-8">
                            {shopOwnerData?.shop_phone || shopOwnerData?.phone || 'Not provided'}
                          </div>
                        </div>
                        <div className="row mb-3">
                          <div className="col-sm-4">
                            <strong>Address:</strong>
                          </div>
                          <div className="col-sm-8">
                            {shopOwnerData?.shop_address || shopOwnerData?.address || 'Not provided'}
                          </div>
                        </div>
                        <div className="row mb-3">
                          <div className="col-sm-4">
                            <strong>GST Number:</strong>
                          </div>
                          <div className="col-sm-8">
                            {shopOwnerData?.gst_number || 'Not provided'}
                          </div>
                        </div>
                      </>
                    ) : (
                      // Edit Mode
                      <form onSubmit={handleUpdateShop}>
                        <div className="row mb-3">
                          <div className="col-sm-4">
                            <label htmlFor="shopName" className="form-label">
                              <strong>Shop Name:</strong>
                            </label>
                          </div>
                          <div className="col-sm-8">
                            <input
                              type="text"
                              id="shopName"
                              name="shopName"
                              className="form-control"
                              value={editForm.shopName}
                              onChange={handleFormChange}
                              required
                            />
                          </div>
                        </div>
                        <div className="row mb-3">
                          <div className="col-sm-4">
                            <label htmlFor="ownerName" className="form-label">
                              <strong>Owner Name:</strong>
                            </label>
                          </div>
                          <div className="col-sm-8">
                            <input
                              type="text"
                              id="ownerName"
                              name="ownerName"
                              className="form-control"
                              value={editForm.ownerName}
                              onChange={handleFormChange}
                              required
                            />
                          </div>
                        </div>
                        <div className="row mb-3">
                          <div className="col-sm-4">
                            <label htmlFor="email" className="form-label">
                              <strong>Email:</strong>
                            </label>
                          </div>
                          <div className="col-sm-8">
                            <input
                              type="email"
                              id="email"
                              name="email"
                              className="form-control"
                              value={editForm.email}
                              onChange={handleFormChange}
                              required
                            />
                          </div>
                        </div>
                        <div className="row mb-3">
                          <div className="col-sm-4">
                            <label htmlFor="phone" className="form-label">
                              <strong>Phone:</strong>
                            </label>
                          </div>
                          <div className="col-sm-8">
                            <input
                              type="tel"
                              id="phone"
                              name="phone"
                              className="form-control"
                              value={editForm.phone}
                              onChange={handleFormChange}
                              placeholder="Enter phone number"
                            />
                          </div>
                        </div>
                        <div className="row mb-3">
                          <div className="col-sm-4">
                            <label htmlFor="address" className="form-label">
                              <strong>Address:</strong>
                            </label>
                          </div>
                          <div className="col-sm-8">
                            <textarea
                              id="address"
                              name="address"
                              className="form-control"
                              rows="3"
                              value={editForm.address}
                              onChange={handleFormChange}
                              placeholder="Enter shop address"
                            />
                          </div>
                        </div>
                        <div className="row mb-3">
                          <div className="col-sm-4">
                            <label htmlFor="gstNumber" className="form-label">
                              <strong>GST Number:</strong>
                            </label>
                          </div>
                          <div className="col-sm-8">
                            <input
                              type="text"
                              id="gstNumber"
                              name="gstNumber"
                              className="form-control"
                              value={editForm.gstNumber}
                              onChange={handleFormChange}
                              placeholder="Enter GST Number"
                            />
                          </div>
                        </div>
                      </form>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Permission Management Modal */}
      {showPermissionModal && selectedEmployee && (
        <div className="modal show d-block" style={{backgroundColor: 'rgba(0,0,0,0.5)'}}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">
                  <i className="fas fa-shield-alt me-2"></i>
                  Manage Permissions - {selectedEmployee.full_name}
                </h5>
                <button 
                  type="button" 
                  className="btn-close" 
                  onClick={() => setShowPermissionModal(false)}
                ></button>
              </div>
              <div className="modal-body">
                <p className="text-muted small mb-3">
                  Select the permissions you want to grant to this employee.
                </p>
                
                <div className="mb-3">
                  <h6 className="text-primary mb-2">
                    <i className="fas fa-receipt me-2"></i>Bill Management
                  </h6>
                  <div className="form-check mb-2">
                    <input 
                      className="form-check-input" 
                      type="checkbox" 
                      id="view_bills"
                      checked={permissions.view_bills}
                      onChange={() => handlePermissionChange('view_bills')}
                    />
                    <label className="form-check-label" htmlFor="view_bills">
                      View Bills
                    </label>
                  </div>
                  <div className="form-check mb-2">
                    <input 
                      className="form-check-input" 
                      type="checkbox" 
                      id="create_bills"
                      checked={permissions.create_bills}
                      onChange={() => handlePermissionChange('create_bills')}
                    />
                    <label className="form-check-label" htmlFor="create_bills">
                      Create Bills
                    </label>
                  </div>
                  <div className="form-check mb-2">
                    <input 
                      className="form-check-input" 
                      type="checkbox" 
                      id="edit_bills"
                      checked={permissions.edit_bills}
                      onChange={() => handlePermissionChange('edit_bills')}
                    />
                    <label className="form-check-label" htmlFor="edit_bills">
                      Edit Bills
                    </label>
                  </div>
                  <div className="form-check mb-2">
                    <input 
                      className="form-check-input" 
                      type="checkbox" 
                      id="delete_bills"
                      checked={permissions.delete_bills}
                      onChange={() => handlePermissionChange('delete_bills')}
                    />
                    <label className="form-check-label" htmlFor="delete_bills">
                      Delete Bills
                    </label>
                  </div>
                </div>

                <div className="mb-3">
                  <h6 className="text-primary mb-2">
                    <i className="fas fa-users me-2"></i>Customer Management
                  </h6>
                  <div className="form-check mb-2">
                    <input 
                      className="form-check-input" 
                      type="checkbox" 
                      id="view_customers"
                      checked={permissions.view_customers}
                      onChange={() => handlePermissionChange('view_customers')}
                    />
                    <label className="form-check-label" htmlFor="view_customers">
                      View Customers
                    </label>
                  </div>
                  <div className="form-check mb-2">
                    <input 
                      className="form-check-input" 
                      type="checkbox" 
                      id="manage_customers"
                      checked={permissions.manage_customers}
                      onChange={() => handlePermissionChange('manage_customers')}
                    />
                    <label className="form-check-label" htmlFor="manage_customers">
                      Manage Customers
                    </label>
                  </div>
                </div>

                <div className="mb-3">
                  <h6 className="text-primary mb-2">
                    <i className="fas fa-chart-bar me-2"></i>Reports & Inventory
                  </h6>
                  <div className="form-check mb-2">
                    <input 
                      className="form-check-input" 
                      type="checkbox" 
                      id="view_reports"
                      checked={permissions.view_reports}
                      onChange={() => handlePermissionChange('view_reports')}
                    />
                    <label className="form-check-label" htmlFor="view_reports">
                      View Reports
                    </label>
                  </div>
                  <div className="form-check mb-2">
                    <input 
                      className="form-check-input" 
                      type="checkbox" 
                      id="manage_inventory"
                      checked={permissions.manage_inventory}
                      onChange={() => handlePermissionChange('manage_inventory')}
                    />
                    <label className="form-check-label" htmlFor="manage_inventory">
                      Manage Inventory
                    </label>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => setShowPermissionModal(false)}
                >
                  Cancel
                </button>
                <button 
                  type="button" 
                  className="btn btn-primary"
                  onClick={handleSavePermissions}
                >
                  <i className="fas fa-save me-2"></i>
                  Save Permissions
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div className="modal show d-block" style={{backgroundColor: 'rgba(0,0,0,0.7)'}} onClick={() => setShowConfirmModal(false)}>
          <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content border-0 shadow-lg">
              <div className="modal-header bg-danger text-white border-0">
                <h5 className="modal-title fw-bold">
                  {confirmModalData.title}
                </h5>
                <button 
                  type="button" 
                  className="btn-close btn-close-white" 
                  onClick={() => setShowConfirmModal(false)}
                ></button>
              </div>
              <div className="modal-body py-4">
                {typeof confirmModalData.message === 'string' ? (
                  <p className="mb-0">{confirmModalData.message}</p>
                ) : (
                  confirmModalData.message
                )}
              </div>
              <div className="modal-footer border-0 bg-light">
                <button 
                  type="button" 
                  className="btn btn-secondary px-4"
                  onClick={() => setShowConfirmModal(false)}
                >
                  <i className="fas fa-times me-2"></i>
                  Cancel
                </button>
                <button 
                  type="button" 
                  className={`btn ${confirmModalData.confirmClass} px-4`}
                  onClick={() => {
                    if (confirmModalData.onConfirm) {
                      confirmModalData.onConfirm();
                    }
                  }}
                >
                  <i className="fas fa-check me-2"></i>
                  {confirmModalData.confirmText}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;