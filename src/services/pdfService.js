// PDF Service for generating printable receipts
// This service handles PDF generation and printing functionality

export const generatePrintableReceipt = (billData) => {
  // Create a printable HTML structure for the receipt
  const printContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Receipt - ${billData.billNumber}</title>
      <style>
        body { 
          font-family: Arial, sans-serif; 
          margin: 20px; 
          font-size: 14px;
        }
        .header { 
          text-align: center; 
          border-bottom: 2px solid #000; 
          padding-bottom: 10px; 
          margin-bottom: 20px;
        }
        .shop-name { 
          font-size: 24px; 
          font-weight: bold; 
          margin-bottom: 5px;
        }
        .bill-info { 
          display: flex; 
          justify-content: space-between; 
          margin-bottom: 20px;
        }
        .customer-info { 
          margin-bottom: 20px;
        }
        .items-table { 
          width: 100%; 
          border-collapse: collapse; 
          margin-bottom: 20px;
        }
        .items-table th, .items-table td { 
          border: 1px solid #000; 
          padding: 8px; 
          text-align: left;
        }
        .items-table th { 
          background-color: #f0f0f0; 
          font-weight: bold;
        }
        .total-section { 
          text-align: right; 
          margin-top: 20px;
        }
        .total-row { 
          font-size: 18px; 
          font-weight: bold; 
          margin: 5px 0;
        }
        .footer { 
          margin-top: 30px; 
          text-align: center; 
          border-top: 1px solid #000; 
          padding-top: 10px;
        }
        @media print {
          body { margin: 0; }
          .no-print { display: none; }
        }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="shop-name">${billData.shopName || 'Gold Shop'}</div>
        <div>${billData.shopAddress || ''}</div>
        <div>${billData.shopPhone || ''}</div>
      </div>
      
      <div class="bill-info">
        <div>
          <strong>Bill No:</strong> ${billData.billNumber}<br>
          <strong>Date:</strong> ${new Date(billData.date).toLocaleDateString('en-IN')}
        </div>
        <div>
          <strong>Customer:</strong> ${billData.customerName}<br>
          <strong>Phone:</strong> ${billData.customerPhone}
        </div>
      </div>
      
      <table class="items-table">
        <thead>
          <tr>
            <th>Item</th>
            <th>Weight (g)</th>
            <th>Purity</th>
            <th>Rate (₹/g)</th>
            <th>Making (₹)</th>
            <th>Total (₹)</th>
          </tr>
        </thead>
        <tbody>
          ${billData.goldItems.map(item => `
            <tr>
              <td>${item.itemName}</td>
              <td>${item.weight}</td>
              <td>${item.purity}</td>
              <td>${item.pricePerGram}</td>
              <td>${item.makingCharges}</td>
              <td>${item.total.toFixed(2)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
      
      <div class="total-section">
        <div>Total Weight: <strong>${billData.totalWeight.toFixed(2)} g</strong></div>
        <div class="total-row">Total Amount: <strong>₹${billData.totalPrice.toFixed(2)}</strong></div>
      </div>
      
      <div class="footer">
        <p>Thank you for your business!</p>
        <p>This is a computer generated receipt.</p>
      </div>
    </body>
    </html>
  `;
  
  return printContent;
};

export const printReceipt = (billData) => {
  const printContent = generatePrintableReceipt(billData);
  
  // Create a new window for printing
  const printWindow = window.open('', '_blank');
  printWindow.document.open();
  printWindow.document.write(printContent);
  printWindow.document.close();
  
  // Wait for content to load then print
  printWindow.onload = () => {
    printWindow.print();
    printWindow.close();
  };
};

export const downloadReceiptHTML = (billData) => {
  const printContent = generatePrintableReceipt(billData);
  const blob = new Blob([printContent], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  
  const a = document.createElement('a');
  a.href = url;
  a.download = `receipt-${billData.billNumber}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};
