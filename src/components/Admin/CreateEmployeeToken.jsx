import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAdmin } from '../../contexts/AdminContext';

const CreateEmployeeToken = () => {
  const [formData, setFormData] = useState({
    employeeName: '',
    employeeEmail: '',
    permissions: ['create_bills', 'view_customers']
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [generatedToken, setGeneratedToken] = useState(null);

  const { generateEmployeeToken } = useAdmin();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    setError('');
  };

  const handlePermissionChange = (permission) => {
    const updatedPermissions = formData.permissions.includes(permission)
      ? formData.permissions.filter(p => p !== permission)
      : [...formData.permissions, permission];
    
    setFormData({
      ...formData,
      permissions: updatedPermissions
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.employeeName) {
      setError('Employee name is required');
      return;
    }

    if (formData.permissions.length === 0) {
      setError('Please select at least one permission');
      return;
    }

    try {
      setLoading(true);
      setError('');
      const tokenData = await generateEmployeeToken(formData);
      setGeneratedToken(tokenData);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const copyToken = () => {
    navigator.clipboard.writeText(generatedToken.token);
    alert('Token copied to clipboard!');
  };

  if (generatedToken) {
    return (
      <div className="bg-light py-4" style={{minHeight: 'calc(100vh - 75px)'}}>
        <div className="container">
          <div className="row justify-content-center">
            <div className="col-md-8">
              <div className="card shadow">
                <div className="card-body text-center p-5">
                  <div className="text-success mb-4">
                    <i className="fas fa-check-circle fa-4x"></i>
                  </div>
                  <h3 className="text-success mb-3">Employee Token Created!</h3>
                  <p className="text-muted mb-4">
                    Share this token with {formData.employeeName} to join your shop
                  </p>
                  
                  <div className="card bg-light border-2 border-primary mb-4">
                    <div className="card-body">
                      <h5 className="text-primary mb-3">Employee Token</h5>
                      <div className="d-flex align-items-center justify-content-center">
                        <code className="bg-white p-3 rounded border flex-grow-1 text-center fs-4 fw-bold">
                          {generatedToken.token}
                        </code>
                        <button 
                          onClick={copyToken}
                          className="btn btn-outline-primary ms-3"
                        >
                          <i className="fas fa-copy"></i>
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="row text-start mb-4">
                    <div className="col-md-6">
                      <h6 className="text-muted mb-2">Employee Details:</h6>
                      <p className="mb-1"><strong>Name:</strong> {formData.employeeName}</p>
                      {formData.employeeEmail && (
                        <p className="mb-1"><strong>Email:</strong> {formData.employeeEmail}</p>
                      )}
                    </div>
                    <div className="col-md-6">
                      <h6 className="text-muted mb-2">Permissions:</h6>
                      {formData.permissions.map(permission => (
                        <span key={permission} className="badge bg-primary me-1 mb-1">
                          {permission.replace('_', ' ').toUpperCase()}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="alert alert-info">
                    <i className="fas fa-info-circle me-2"></i>
                    <strong>Instructions for Employee:</strong>
                    <ol className="text-start mt-2 mb-0">
                      <li>Go to the employee login page</li>
                      <li>Click "Join Shop" or "Sign Up"</li>
                      <li>Enter this token during registration</li>
                      <li>Complete their account setup</li>
                    </ol>
                  </div>

                  <div className="d-flex gap-3 justify-content-center">
                    <button 
                      onClick={() => {
                        setGeneratedToken('');
                        setFormData({
                          employeeName: '',
                          employeeEmail: '',
                          permissions: ['create_bills', 'view_customers']
                        });
                      }}
                      className="btn btn-outline-primary"
                    >
                      <i className="fas fa-plus me-2"></i>
                      Create Another Token
                    </button>
                    <Link to="/admin/dashboard" className="btn btn-primary">
                      <i className="fas fa-arrow-left me-2"></i>
                      Back to Dashboard
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const availablePermissions = [
    { id: 'create_bills', label: 'Create Bills', icon: 'fas fa-plus-circle', description: 'Allow creating new bills and invoices' },
    { id: 'view_bills', label: 'View All Bills', icon: 'fas fa-receipt', description: 'View and search all shop bills' },
    { id: 'view_customers', label: 'View Customers', icon: 'fas fa-users', description: 'Access customer list and information' },
    { id: 'edit_customers', label: 'Edit Customers', icon: 'fas fa-user-edit', description: 'Modify customer information' },
    { id: 'view_analytics', label: 'View Analytics', icon: 'fas fa-chart-bar', description: 'Access business statistics and reports' },
    { id: 'scan_qr', label: 'Scan QR Codes', icon: 'fas fa-qrcode', description: 'Scan QR codes for customer lookup' },
    { id: 'view_gold_rates', label: 'View Gold Rates', icon: 'fas fa-coins', description: 'Access current gold rate information' }
  ];

  return (
    <div className="bg-light py-4" style={{minHeight: 'calc(100vh - 75px)'}}>
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-md-8">
            {/* Header */}
            <div className="d-flex align-items-center mb-4">
              <Link to="/admin/dashboard" className="btn btn-outline-primary me-3">
                <i className="fas fa-arrow-left"></i>
              </Link>
              <div>
                <h3 className="mb-1">Create Employee Token</h3>
                <p className="text-muted mb-0">Generate access token for new employee</p>
              </div>
            </div>

            <div className="card shadow">
              <div className="card-body p-4">
                {error && (
                  <div className="alert alert-danger">
                    <i className="fas fa-exclamation-triangle me-2"></i>
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmit}>
                  <div className="row mb-4">
                    <div className="col-md-6">
                      <label htmlFor="employeeName" className="form-label fw-semibold">
                        <i className="fas fa-user me-2"></i>Employee Name *
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        id="employeeName"
                        name="employeeName"
                        value={formData.employeeName}
                        onChange={handleChange}
                        placeholder="Full name of the employee"
                        disabled={loading}
                        required
                      />
                    </div>
                    <div className="col-md-6">
                      <label htmlFor="employeeEmail" className="form-label fw-semibold">
                        <i className="fas fa-envelope me-2"></i>Employee Email (Optional)
                      </label>
                      <input
                        type="email"
                        className="form-control"
                        id="employeeEmail"
                        name="employeeEmail"
                        value={formData.employeeEmail}
                        onChange={handleChange}
                        placeholder="employee@example.com"
                        disabled={loading}
                      />
                    </div>
                  </div>

                  <div className="mb-4">
                    <label className="form-label fw-semibold">
                      <i className="fas fa-key me-2"></i>Permissions *
                    </label>
                    <p className="text-muted small mb-3">Select what this employee can do in the system</p>
                    
                    <div className="row">
                      {availablePermissions.map(permission => (
                        <div key={permission.id} className="col-12 mb-3">
                          <div className="card border-0 bg-light">
                            <div className="card-body py-3">
                              <div className="form-check">
                                <input
                                  className="form-check-input"
                                  type="checkbox"
                                  id={permission.id}
                                  checked={formData.permissions.includes(permission.id)}
                                  onChange={() => handlePermissionChange(permission.id)}
                                  disabled={loading}
                                />
                                <label className="form-check-label w-100" htmlFor={permission.id}>
                                  <div className="d-flex align-items-center">
                                    <i className={`${permission.icon} me-3 text-primary`} style={{width: '20px'}}></i>
                                    <div>
                                      <div className="fw-semibold">{permission.label}</div>
                                      <small className="text-muted">{permission.description}</small>
                                    </div>
                                  </div>
                                </label>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="alert alert-info">
                    <i className="fas fa-lightbulb me-2"></i>
                    <strong>Note:</strong> The generated token will allow the employee to create an account 
                    and join your shop with the selected permissions. You can revoke access anytime from the dashboard.
                  </div>

                  <div className="d-flex gap-3">
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={loading || formData.permissions.length === 0}
                    >
                      {loading ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2"></span>
                          Generating Token...
                        </>
                      ) : (
                        <>
                          <i className="fas fa-key me-2"></i>
                          Generate Employee Token
                        </>
                      )}
                    </button>
                    <Link to="/admin/dashboard" className="btn btn-outline-secondary">
                      Cancel
                    </Link>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateEmployeeToken;