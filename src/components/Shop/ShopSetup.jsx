import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useShop } from '../../contexts/ShopContext';

const ShopSetup = () => {
  const { currentUser } = useAuth();
  const { createNewShop, shop, shopId, userRole } = useShop();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    phoneNumber: '',
    email: '',
    gstin: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Redirect if user already has a shop or is an employee
  useEffect(() => {
    if (shopId || userRole === 'employee') {
      console.log('ShopSetup: User already has shop access, redirecting to dashboard');
      navigate('/dashboard', { replace: true });
    }
  }, [shopId, userRole, navigate]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!currentUser) {
      setError('You must be logged in to create a shop');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const shopData = {
        ...formData
      };

      await createNewShop(shopData);
      
      // Navigate to dashboard after successful creation
      navigate('/dashboard');
    } catch (error) {
      console.error('Error creating shop:', error);
      setError(error.message || 'Failed to create shop');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container py-4">
      <div className="row justify-content-center">
        <div className="col-lg-6">
          <div className="card shadow">
            <div className="card-header bg-warning text-dark">
              <h3 className="mb-0 text-center">
                <i className="fas fa-store me-2"></i>
                Shop Setup Required
              </h3>
            </div>
            <div className="card-body">
              <div className="alert alert-info">
                <i className="fas fa-info-circle me-2"></i>
                Please set up your shop details to start using the billing system.
              </div>

              {error && (
                <div className="alert alert-danger">
                  <i className="fas fa-exclamation-triangle me-2"></i>
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label htmlFor="name" className="form-label">
                    Shop Name <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    placeholder="Enter your shop name"
                    required
                  />
                </div>

                <div className="mb-3">
                  <label htmlFor="address" className="form-label">
                    Shop Address <span className="text-danger">*</span>
                  </label>
                  <textarea
                    className="form-control"
                    id="address"
                    name="address"
                    value={formData.address}
                    onChange={handleInputChange}
                    placeholder="Enter complete shop address"
                    rows={3}
                    required
                  />
                </div>

                <div className="mb-3">
                  <label htmlFor="phoneNumber" className="form-label">
                    Phone Number <span className="text-danger">*</span>
                  </label>
                  <input
                    type="tel"
                    className="form-control"
                    id="phoneNumber"
                    name="phoneNumber"
                    value={formData.phoneNumber}
                    onChange={handleInputChange}
                    placeholder="Enter shop phone number"
                    required
                  />
                </div>

                <div className="mb-3">
                  <label htmlFor="email" className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-control"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="Enter shop email (optional)"
                  />
                </div>

                <div className="mb-3">
                  <label htmlFor="gstin" className="form-label">GSTIN</label>
                  <input
                    type="text"
                    className="form-control"
                    id="gstin"
                    name="gstin"
                    value={formData.gstin}
                    onChange={handleInputChange}
                    placeholder="Enter GSTIN (optional)"
                  />
                  <div className="form-text">
                    GST Identification Number (if applicable)
                  </div>
                </div>

                <div className="d-grid">
                  <button 
                    type="submit" 
                    className="btn btn-warning btn-lg"
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                        Creating Shop...
                      </>
                    ) : (
                      <>
                        <i className="fas fa-check me-2"></i>
                        Create Shop
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ShopSetup;
