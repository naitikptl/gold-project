# Gold Shop Management API - PHP Backend

A complete PHP core backend for the Gold Shop Management System with MySQL database.

## Features

- **Authentication**: JWT-based authentication with email and phone support
- **Shop Management**: Create and manage gold shops with employee system
- **Bill Management**: Create, retrieve, and manage customer bills
- **Customer Management**: Customer database with search and history
- **Gold Rates**: Daily gold rate management for different gold types
- **Employee System**: Token-based employee invitation system

## Setup Instructions

### 1. Database Setup

1. Create a MySQL database named `gold_shop_db`
2. Import the schema from `backend/database/schema.sql`

```sql
mysql -u root -p < backend/database/schema.sql
```

### 2. Configuration

Update database credentials in `backend/config/database.php`:

```php
private $host = 'localhost';
private $db_name = 'gold_shop_db';
private $username = 'root';
private $password = 'your_password';
```

### 3. Web Server Setup

#### Option 1: PHP Built-in Server (Development)
```bash
cd backend
php -S localhost:8080
```

#### Option 2: Apache/Nginx (Production)

**Apache (.htaccess)**:
```apache
RewriteEngine On
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule ^(.*)$ index.php [QSA,L]
```

**Nginx**:
```nginx
location /backend/ {
    try_files $uri $uri/ /backend/index.php?$query_string;
}
```

## API Endpoints

### Authentication (`/api/auth`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth?endpoint=register` | User registration |
| POST | `/api/auth?endpoint=login` | User login |
| GET | `/api/auth?endpoint=verify-token` | Verify JWT token |
| GET | `/api/auth?endpoint=profile` | Get user profile |

### Shops (`/api/shops`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/shops?endpoint=create` | Create new shop |
| GET | `/api/shops?endpoint=get&shopId=ID` | Get shop by ID |
| GET | `/api/shops?endpoint=by-owner` | Get shop by owner |
| GET | `/api/shops?endpoint=user-shops` | Get user's shops |
| PUT | `/api/shops?endpoint=update` | Update shop |
| POST | `/api/shops?endpoint=join` | Join shop with token |
| POST | `/api/shops?endpoint=create-employee-token` | Create employee token |
| GET | `/api/shops?endpoint=validate-token&token=TOKEN` | Validate employee token |
| GET | `/api/shops?endpoint=employees&shopId=ID` | Get shop employees |

### Bills (`/api/bills`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/bills?endpoint=create` | Create new bill |
| GET | `/api/bills?endpoint=get&id=ID` | Get bill by ID |
| GET | `/api/bills?endpoint=shop&shopId=ID` | Get bills by shop |
| GET | `/api/bills?endpoint=customer&customerPhone=PHONE&shopId=ID` | Get bills by customer |
| GET | `/api/bills?endpoint=user` | Get bills by user |
| GET | `/api/bills?endpoint=generate-number&shopId=ID` | Generate bill number |

### Customers (`/api/customers`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/customers?endpoint=create` | Create customer |
| GET | `/api/customers?endpoint=search&shopId=ID&query=QUERY` | Search customers |
| GET | `/api/customers?endpoint=by-phone&shopId=ID&phoneNumber=PHONE` | Get customer by phone |
| GET | `/api/customers?endpoint=shop&shopId=ID` | Get customers by shop |
| GET | `/api/customers?endpoint=stats&shopId=ID&customerId=ID` | Get customer stats |
| GET | `/api/customers?endpoint=history&shopId=ID&phoneNumber=PHONE` | Get customer history |
| PUT | `/api/customers?endpoint=update` | Update customer |

### Gold Rates (`/api/gold-rates`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/gold-rates?endpoint=save` | Save gold rates |
| GET | `/api/gold-rates?endpoint=get&shopId=ID&rateDate=DATE` | Get rates by date |
| GET | `/api/gold-rates?endpoint=today&shopId=ID` | Get today's rates |
| GET | `/api/gold-rates?endpoint=history&shopId=ID` | Get rates history |
| GET | `/api/gold-rates?endpoint=default` | Get default rates |

## Authentication

All protected endpoints require a Bearer token in the Authorization header:

```
Authorization: Bearer YOUR_JWT_TOKEN
```

## Request/Response Examples

### User Registration
```bash
curl -X POST http://localhost:8080/api/auth?endpoint=register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "phoneNumber": "9876543210",
    "password": "password123",
    "fullName": "John Doe"
  }'
```

### Create Bill
```bash
curl -X POST http://localhost:8080/api/bills?endpoint=create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "shopId": 1,
    "billNumber": "BILL-001",
    "customerPhone": "9876543210",
    "customerName": "Customer Name",
    "totalAmount": 5000,
    "finalAmount": 4800,
    "discount": 200,
    "items": [
      {
        "itemType": "Ring",
        "goldType": "22K",
        "weight": 10.5,
        "ratePerGram": 400,
        "makingCharges": 800,
        "amount": 5000
      }
    ]
  }'
```

## Database Schema

The database includes the following main tables:

- `users` - User authentication and profiles
- `shops` - Shop information and settings
- `shop_users` - Many-to-many relationship for shop employees
- `employee_tokens` - Token-based employee invitation system
- `customers` - Customer information per shop
- `bills` - Bill headers with customer and payment info
- `bill_items` - Individual items in each bill
- `gold_rates` - Daily gold rates per shop
- `customer_stats` - Customer purchase statistics

## Security Features

- JWT-based authentication
- Password hashing with PHP's `password_hash()`
- Input validation and sanitization
- SQL injection prevention with prepared statements
- CORS headers for cross-origin requests
- Role-based access control (shop owners vs employees)

## Error Handling

The API returns standardized JSON responses:

```json
{
  "success": true/false,
  "message": "Success/error message",
  "data": {...},
  "timestamp": "2026-01-07 12:00:00"
}
```

## Development

- PHP 7.4+ required
- MySQL 5.7+ or MariaDB 10.2+
- PDO MySQL extension
- JSON extension

## Production Deployment

1. Use environment variables for sensitive configuration
2. Enable HTTPS
3. Set up proper error logging
4. Configure database connection pooling
5. Implement rate limiting
6. Set up database backups
