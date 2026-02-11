import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useShop } from '../../contexts/ShopContext';
import { useAdmin } from '../../contexts/AdminContext';
import { createBill, generateBillNumber } from '../../services/billService';
import { getCustomerByPhone, createOrUpdateCustomer, updateCustomerStats, normalizePhoneNumber } from '../../services/customerService';
import { getGoldRatesForShop } from '../../services/goldRateService';

const NewBill = () => {
  const [customerInfo, setCustomerInfo] = useState({
    name: '',
    phone: '',
    address: ''
  });
  const [goldItems, setGoldItems] = useState([{
    itemName: '',
    weight: '',
    purity: '',
    pricePerGram: '',
    makingCharges: '',
    total: 0
  }]);
  const [gstSettings, setGstSettings] = useState({
    enabled: true,
    rate: 3, // 3% GST for gold jewelry in India
    inclusive: false // GST exclusive by default
  });
  const [searchingCustomer, setSearchingCustomer] = useState(false);
  const [customerFound, setCustomerFound] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState('');
  const [goldRates, setGoldRates] = useState({
    '24K': 6800,
    '22K': 6232,
    '18K': 5800,
    '14K': 3978
  });
  const [ratesLoading, setRatesLoading] = useState(false);

  // Quick templates for common gold items
  const goldItemTemplates = [
    { name: 'Gold Ring', purity: '22K', avgWeight: '5.0' },
    { name: 'Gold Necklace', purity: '22K', avgWeight: '15.0' },
    { name: 'Gold Earrings', purity: '22K', avgWeight: '8.0' },
    { name: 'Gold Bracelet', purity: '22K', avgWeight: '12.0' },
    { name: 'Gold Chain', purity: '22K', avgWeight: '10.0' },
    { name: 'Gold Pendant', purity: '22K', avgWeight: '3.0' },
    { name: 'Gold Bangle', purity: '22K', avgWeight: '20.0' },
    { name: 'Gold Coins', purity: '24K', avgWeight: '8.0' }
  ];

  const { currentUser } = useAuth();
  const { shop, shopId, loading } = useShop();
  const { adminUser, shopOwnerData } = useAdmin();
  const navigate = useNavigate();
  
  // Determine if user is admin and get appropriate context
  const isAdmin = adminUser && shopOwnerData;
  const effectiveShopId = isAdmin ? shopOwnerData?.id : shopId;
  const effectiveShop = isAdmin ? shopOwnerData : shop;

  // Fetch gold rates directly
  const fetchGoldRates = async () => {
    console.log('NewBill: fetchGoldRates called with shopId:', effectiveShopId);
    console.log('NewBill: shop object:', effectiveShop);
    
    if (!effectiveShopId) {
      console.log('NewBill: No shopId available, skipping fetch');
      return;
    }
    
    try {
      console.log('NewBill: Starting gold rate fetch with shopId:', effectiveShopId);
      setRatesLoading(true);
      const ratesData = await getGoldRatesForShop(effectiveShopId);
      console.log('NewBill: Raw rates data received:', ratesData);
      
      if (ratesData && ratesData.rates) {
        console.log('NewBill: Setting gold rates:', ratesData.rates);
        setGoldRates(ratesData.rates);
        console.log('NewBill: Gold rates state updated successfully');
      } else {
        console.log('NewBill: No rates data in response');
      }
    } catch (error) {
      console.error('NewBill: Error fetching gold rates:', error);
    } finally {
      setRatesLoading(false);
      console.log('NewBill: Fetch completed, ratesLoading set to false');
    }
  };

  // Debug gold rates
  useEffect(() => {
    console.log('NewBill: Gold rates updated:', goldRates);
  }, [goldRates]);

  useEffect(() => {
    console.log('NewBill: useEffect triggered - loading:', loading, 'shopId:', effectiveShopId);
    
    if (effectiveShopId) {
      console.log('NewBill: Shop ID available, fetching gold rates');
      // Fetch gold rates when shopId is available
      fetchGoldRates();
    } else if (!loading) {
      console.log('NewBill: No shop ID available after loading');
    } else {
      console.log('NewBill: Still loading shop data...');
    }
  }, [effectiveShopId, loading]);

  // Manual refresh function for testing
  const handleManualRefresh = () => {
    console.log('NewBill: Manual refresh triggered');
    fetchGoldRates();
  };

  const handleCustomerSearch = async (phone) => {
    if (!phone || phone.length < 10) {
      setCustomerFound(false);
      return;
    }

    try {
      setSearchingCustomer(true);
      const normalizedPhone = normalizePhoneNumber(phone); // Normalize before search
      const customer = await getCustomerByPhone(normalizedPhone, effectiveShopId);
      
      if (customer) {
        console.log('Customer found:', customer);
        setCustomerInfo({
          name: customer.name || '',
          phone: customer.phone || normalizedPhone,
          email: customer.email || '',
          address: customer.address || ''
        });
        setCustomerFound(true);
      } else {
        setCustomerFound(false);
      }
    } catch (error) {
      console.error('Error searching customer:', error);
      setCustomerFound(false);
    } finally {
      setSearchingCustomer(false);
    }
  };

  const handleCustomerInfoChange = (e) => {
    const { name, value } = e.target;
    setCustomerInfo(prev => ({
      ...prev,
      [name]: value
    }));

    if (name === 'phone') {
      handleCustomerSearch(value);
    }
  };

  const handleGoldItemChange = (index, field, value) => {
    const updatedItems = [...goldItems];
    updatedItems[index] = {
      ...updatedItems[index],
      [field]: value
    };

    // Calculate total for this item
    const item = updatedItems[index];
    const weight = parseFloat(item.weight) || 0;
    const pricePerGram = parseFloat(item.pricePerGram) || 0;
    const makingCharges = parseFloat(item.makingCharges) || 0;
    const total = (weight * pricePerGram) + makingCharges;
    updatedItems[index].total = total;

    setGoldItems(updatedItems);
  };

  const addGoldItem = () => {
    setGoldItems([...goldItems, {
      itemName: '',
      weight: '',
      purity: '',
      pricePerGram: '',
      makingCharges: '',
      total: 0
    }]);
  };

  const removeGoldItem = (index) => {
    if (goldItems.length > 1) {
      const updatedItems = goldItems.filter((_, i) => i !== index);
      setGoldItems(updatedItems);
    }
  };

  const applyTemplate = (index, template) => {
    const updatedItems = [...goldItems];
    updatedItems[index] = {
      ...updatedItems[index],
      itemName: template.name,
      purity: template.purity,
      weight: template.avgWeight
    };
    setGoldItems(updatedItems);
  };

  const getCurrentGoldRate = (purity) => {
    const rate = goldRates[purity] || goldRates['22K'] || 5700;
    console.log('NewBill: getCurrentGoldRate - Purity:', purity, 'Rate:', rate);
    return rate;
  };

  const applyCurrentRate = (index) => {
    const updatedItems = [...goldItems];
    const item = updatedItems[index];
    if (item.purity) {
      const rate = getCurrentGoldRate(item.purity);
      updatedItems[index] = {
        ...item,
        pricePerGram: rate.toString()
      };
      
      // Recalculate total
      const weight = parseFloat(item.weight) || 0;
      const makingCharges = parseFloat(item.makingCharges) || 0;
      updatedItems[index].total = (weight * rate) + makingCharges;
      
      setGoldItems(updatedItems);
    }
  };

  const calculateTotals = () => {
    const totalWeight = goldItems.reduce((sum, item) => sum + (parseFloat(item.weight) || 0), 0);
    
    // Calculate base cost (weight * rate) and total making charges separately
    let baseAmount = 0;
    let totalMakingCharges = 0;
    
    goldItems.forEach(item => {
      const weight = parseFloat(item.weight) || 0;
      const pricePerGram = parseFloat(item.pricePerGram) || 0;
      const makingCharges = parseFloat(item.makingCharges) || 0;
      
      baseAmount += (weight * pricePerGram);
      totalMakingCharges += makingCharges;
    });
    
    // Subtotal is base amount + making charges
    const subtotal = baseAmount + totalMakingCharges;
    
    let gstAmount = 0;
    if (gstSettings.enabled) {
      if (gstSettings.inclusive) {
        // GST inclusive: GST = subtotal * rate / (100 + rate)
        gstAmount = subtotal * (gstSettings.rate / (100 + gstSettings.rate));
      } else {
        // GST exclusive: GST = subtotal * rate / 100
        gstAmount = subtotal * (gstSettings.rate / 100);
      }
    }
    
    const totalPrice = gstSettings.inclusive ? subtotal : subtotal + gstAmount;
    
    return { 
      totalWeight, 
      baseAmount: baseAmount.toFixed(2),
      makingCharges: totalMakingCharges.toFixed(2),
      subtotal: subtotal.toFixed(2),
      gstAmount: gstAmount.toFixed(2),
      totalPrice: totalPrice.toFixed(2)
    };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!customerInfo.name || !customerInfo.phone) {
      setError('Please fill in customer name and phone number');
      return;
    }

    if (goldItems.length === 0 || !goldItems[0].itemName) {
      setError('Please add at least one gold item');
      return;
    }

    // Validate gold items
    for (let i = 0; i < goldItems.length; i++) {
      const item = goldItems[i];
      if (!item.itemName || !item.weight || !item.purity || !item.pricePerGram) {
        setError(`Please fill in all fields for item ${i + 1}`);
        return;
      }
      if (isNaN(parseFloat(item.weight)) || parseFloat(item.weight) <= 0) {
        setError(`Please enter a valid weight for item ${i + 1}`);
        return;
      }
      if (isNaN(parseFloat(item.pricePerGram)) || parseFloat(item.pricePerGram) <= 0) {
        setError(`Please enter a valid price per gram for item ${i + 1}`);
        return;
      }
    }

    try {
      setSubmitLoading(true);
      setError('');

      // Create customer if not found
      let customerId = null;
      if (!customerFound) {
        const newCustomer = await createOrUpdateCustomer(
          normalizePhoneNumber(customerInfo.phone), // Normalize phone number
          customerInfo.name,
          customerInfo.email || '',
          customerInfo.address || '',
          effectiveShopId,
          currentUser.uid
        );
        customerId = newCustomer.id;
      }

      // Generate bill number
      const billNumber = await generateBillNumber(effectiveShopId);
      const { totalWeight, baseAmount, makingCharges, subtotal, gstAmount, totalPrice } = calculateTotals();

      // Normalize gold items data types
      const normalizedGoldItems = goldItems.map(item => ({
        ...item,
        weight: parseFloat(item.weight) || 0,
        pricePerGram: parseFloat(item.pricePerGram) || 0,
        makingCharges: parseFloat(item.makingCharges) || 0,
        totalPrice: parseFloat(item.totalPrice) || 0
      }));

      // Create bill
      const billData = {
        billNumber,
        shopId: effectiveShopId,
        shopName: effectiveShop?.shop_name || effectiveShop?.name || 'Gold Shop',
        shopAddress: effectiveShop?.shop_address || effectiveShop?.address || '',
        shopPhone: effectiveShop?.shop_phone || effectiveShop?.phoneNumber || '',
        shopEmail: effectiveShop?.shop_email || effectiveShop?.email || '',
        shopGstin: effectiveShop?.gst_number || '',
        userId: currentUser.uid, // Add userId for user-based queries
        customerId,
        customerName: customerInfo.name,
        customerPhone: normalizePhoneNumber(customerInfo.phone), // Normalize phone number
        customerAddress: customerInfo.address,
        items: normalizedGoldItems, // Backend expects 'items' not 'goldItems'
        totalWeight,
        baseAmount: parseFloat(baseAmount),
        makingCharges: parseFloat(makingCharges),
        subtotal: parseFloat(subtotal),
        gstSettings,
        gstRate: gstSettings.rate,
        gstAmount: parseFloat(gstAmount),
        totalPrice: parseFloat(totalPrice),
        date: new Date(),
        createdBy: currentUser.uid
      };

      const newBill = await createBill(billData);
      
      // Update customer statistics after bill creation
      if (customerId) {
        try {
          await updateCustomerStats(customerId, parseFloat(totalPrice));
        } catch (statsError) {
          console.error('Error updating customer stats:', statsError);
          // Don't fail the entire process if stats update fails
        }
      } else {
        // Find existing customer and update stats
        try {
          const existingCustomer = await getCustomerByPhone(normalizePhoneNumber(customerInfo.phone), effectiveShopId);
          if (existingCustomer) {
            await updateCustomerStats(existingCustomer.id, parseFloat(totalPrice));
          }
        } catch (statsError) {
          console.error('Error updating existing customer stats:', statsError);
          // Don't fail the entire process if stats update fails
        }
      }
      
      // Navigate to receipt
      navigate(`/receipt/${newBill.id}`);
    } catch (error) {
      console.error('Error creating bill:', error);
      setError('Failed to create bill. Please try again.');
    } finally {
      setSubmitLoading(false);
    }
  };

  const { totalWeight, baseAmount, makingCharges, subtotal, gstAmount, totalPrice } = calculateTotals();

  // Show loading while shop context is loading
  if (loading) {
    return (
      <div className="container py-5">
        <div className="text-center">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="mt-2">Loading shop information...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-4 container-narrow">
      <div className="row justify-content-center">
        <div className="col-12">
          {/* Bill Header */}
          <div className="card border-0 shadow-sm mb-4">
            <div className="card-body text-center py-4">
              <h2 className="fw-bold mb-2 bill-title">
                GOLD SHOP INVOICE
              </h2>
              <div className="row">
                <div className="col-md-6 text-start">
                  <p className="mb-1 fw-semibold">Invoice Date: <span className="fw-normal">{new Date().toLocaleDateString()}</span></p>
                  <p className="mb-0 fw-semibold">Invoice #: <span className="fw-normal">Auto-Generated</span></p>
                </div>
                <div className="col-md-6 text-end">
                  <p className="mb-1 fw-semibold">Shop Name: <span className="fw-normal">{shop?.shop_name || shop?.name || 'Gold Shop'}</span></p>
                  <p className="mb-0 fw-semibold">GSTIN: <span className="fw-normal">{shop?.gst_number || 'N/A'}</span></p>
                </div>
              </div>
            </div>
          </div>

          <div className="card border-0 shadow-sm">
            <div className="card-body p-4">
              {error && (
                <div className="alert alert-danger mb-4">
                  <i className="fas fa-exclamation-triangle me-2"></i>
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit}>
                {/* Bill To Section */}
                <div className="mb-4">
                  <h5 className="border-bottom pb-2 mb-3 section-heading">
                    BILL TO
                  </h5>
                  <div className="row">
                    <div className="col-md-4 mb-3">
                      <label className="form-label fw-semibold">Customer Name *</label>
                      <input
                        type="text"
                        className="form-control input-bordered"
                        name="name"
                        value={customerInfo.name}
                        onChange={handleCustomerInfoChange}
                        placeholder="Enter customer name"
                        required
                      />
                    </div>
                    <div className="col-md-4 mb-3">
                      <label className="form-label fw-semibold">Phone Number *</label>
                      <div className="input-group">
                        <input
                          type="tel"
                          className="form-control input-bordered"
                          name="phone"
                          value={customerInfo.phone}
                          onChange={handleCustomerInfoChange}
                          placeholder="+91 XXXXXXXXXX"
                          required
                        />
                        {searchingCustomer && (
                          <span className="input-group-text bg-light">
                            <i className="fas fa-spinner fa-spin text-primary"></i>
                          </span>
                        )}
                        {customerFound && (
                          <span className="input-group-text bg-success text-white">
                            <i className="fas fa-check"></i>
                          </span>
                        )}
                      </div>
                      {customerFound && (
                        <small className="text-success">
                          <i className="fas fa-check-circle me-1"></i>
                          Existing customer
                        </small>
                      )}
                    </div>
                    <div className="col-md-4 mb-3">
                      <label className="form-label fw-semibold">Address</label>
                      <input
                        type="text"
                        className="form-control input-bordered"
                        name="address"
                        value={customerInfo.address}
                        onChange={handleCustomerInfoChange}
                        placeholder="Enter address"
                      />
                    </div>
                  </div>
                </div>

                {/* Items Table */}
                <div className="mb-4">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <h5 className="fw-bold text-uppercase mb-0" style={{letterSpacing: '1px', color: '#2c3e50'}}>
                      Items
                    </h5>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={addGoldItem}
                    >
                      <i className="fas fa-plus me-2"></i>
                      Add Item
                    </button>
                  </div>
                  
                  <div className="table-responsive">
                    <table className="table table-bordered">
                      <thead className="table-light">
                        <tr>
                          <th width="30%">ITEM DESCRIPTION</th>
                          <th width="12%" className="text-center">WEIGHT (G)</th>
                          <th width="12%" className="text-center">PURITY</th>
                          <th width="18%" className="text-center">RATE/G (₹)</th>
                          <th width="14%" className="text-center">MAKING (₹)</th>
                          <th width="14%" className="text-center">AMOUNT (₹)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {goldItems.map((item, index) => (
                          <tr key={index}>
                            <td>
                              <input
                                type="text"
                                className="form-control"
                                value={item.itemName}
                                onChange={(e) => handleGoldItemChange(index, 'itemName', e.target.value)}
                                placeholder="e.g., Gold Ring"
                                required
                              />
                              <div className="dropdown mt-2">
                                <button
                                  className="btn btn-link btn-sm p-0 text-decoration-none dropdown-toggle"
                                  style={{fontSize: '0.85rem'}}
                                >
                                  Quick Templates
                                </button>
                                <ul className="dropdown-menu">
                                  {goldItemTemplates.map((template, templateIndex) => (
                                    <li key={templateIndex}>
                                      <button
                                        className="dropdown-item"
                                        type="button"
                                        onClick={() => applyTemplate(index, template)}
                                      >
                                        {template.name} ({template.purity})
                                      </button>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            </td>
                            <td>
                              <input
                                type="number"
                                step="0.01"
                                className="form-control text-center"
                                value={item.weight}
                                onChange={(e) => handleGoldItemChange(index, 'weight', e.target.value)}
                                placeholder="0.00"
                                required
                              />
                            </td>
                            <td>
                              <select
                                className="form-select"
                                value={item.purity}
                                onChange={(e) => handleGoldItemChange(index, 'purity', e.target.value)}
                              >
                                <option value="">Select</option>
                                <option value="24K">24K</option>
                                <option value="22K">22K</option>
                                <option value="18K">18K</option>
                                <option value="14K">14K</option>
                              </select>
                            </td>
                            <td>
                              <div className="input-group">
                                <input
                                  type="number"
                                  step="0.01"
                                  className="form-control text-center"
                                  value={item.pricePerGram}
                                  onChange={(e) => handleGoldItemChange(index, 'pricePerGram', e.target.value)}
                                  placeholder="0.00"
                                  required
                                />
                                <button
                                  className="btn btn-outline-secondary"
                                  type="button"
                                  onClick={() => applyCurrentRate(index)}
                                  title="Apply current rate"
                                >
                                  <i className="fas fa-sync-alt"></i>
                                </button>
                              </div>
                            </td>
                            <td>
                              <input
                                type="number"
                                step="0.01"
                                className="form-control text-center"
                                value={item.makingCharges}
                                onChange={(e) => handleGoldItemChange(index, 'makingCharges', e.target.value)}
                                placeholder="0.00"
                              />
                            </td>
                            <td>
                              <div className="d-flex align-items-center gap-2">
                                <input
                                  type="text"
                                  className="form-control text-center fw-bold flex-grow-1"
                                  value={item.total ? `₹${item.total.toFixed(2)}` : '₹0.00'}
                                  readOnly
                                  style={{backgroundColor: '#f8f9fa'}}
                                />
                                {goldItems.length > 1 && (
                                  <button
                                    type="button"
                                    className="btn btn-danger btn-sm"
                                    onClick={() => removeGoldItem(index)}
                                    title="Remove item"
                                  >
                                    <i className="fas fa-trash"></i>
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* GST & Totals Section */}
                <div className="row">
                  <div className="col-md-6">
                    <h5 className="border-bottom pb-2 mb-3 section-heading">
                      TAX DETAILS
                    </h5>
                    <div className="form-check mb-3">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        id="gstEnabled"
                        checked={gstSettings.enabled}
                        onChange={(e) => setGstSettings({...gstSettings, enabled: e.target.checked})}
                      />
                      <label className="form-check-label fw-semibold" htmlFor="gstEnabled">
                        Apply GST
                      </label>
                    </div>
                    {gstSettings.enabled && (
                      <div className="row">
                        <div className="col-6">
                          <label className="form-label">GST Rate (%)</label>
                          <input
                            type="number"
                            className="form-control"
                            value={gstSettings.rate}
                            onChange={(e) => setGstSettings({...gstSettings, rate: parseFloat(e.target.value) || 0})}
                            min="0"
                            max="50"
                            step="0.1"
                          />
                        </div>
                        <div className="col-6">
                          <div className="form-check mt-4">
                            <input
                              className="form-check-input"
                              type="checkbox"
                              id="gstInclusive"
                              checked={gstSettings.inclusive}
                              onChange={(e) => setGstSettings({...gstSettings, inclusive: e.target.checked})}
                            />
                            <label className="form-check-label" htmlFor="gstInclusive">
                              GST Inclusive
                            </label>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="col-md-6">
                    <h5 className="border-bottom pb-2 mb-3 section-heading">
                      BILL SUMMARY
                    </h5>
                    <table className="table table-sm">
                      <tbody>
                        <tr>
                          <td>Total Weight:</td>
                          <td className="text-end fw-bold">{totalWeight.toFixed(2)} g</td>
                        </tr>
                        <tr>
                          <td>Base Amount:</td>
                          <td className="text-end">₹{baseAmount}</td>
                        </tr>
                        <tr>
                          <td>Making Charges:</td>
                          <td className="text-end">₹{makingCharges}</td>
                        </tr>
                        <tr>
                          <td>Subtotal:</td>
                          <td className="text-end">₹{subtotal}</td>
                        </tr>
                        {gstSettings.enabled && (
                          <tr>
                            <td>GST ({gstSettings.rate}%):</td>
                            <td className="text-end">₹{gstAmount}</td>
                          </tr>
                        )}
                        <tr className="table-active">
                          <td className="fw-bold">Total Amount:</td>
                          <td className="text-end fw-bold fs-5 text-success">₹{totalPrice}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Submit Button */}
                <div className="text-center mt-4 pt-4 border-top">
                  <button
                    type="submit"
                    className="btn btn-primary btn-lg px-5"
                    disabled={submitLoading}
                  >
                    {submitLoading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2"></span>
                        Creating Bill...
                      </>
                    ) : (
                      <>
                        <i className="fas fa-receipt me-2"></i>
                        Generate Invoice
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

export default NewBill;
