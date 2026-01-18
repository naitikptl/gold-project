# Gold Shop Management System with Firebase

A modern web application for managing a gold shop's billing system, featuring digital receipts with QR codes, customer purchase tracking, and secure authentication.

## Quick Start

### Starting the Application

**Option 1: Using NPM Scripts (Recommended)**
```bash
# Terminal 1 - Start Backend (PHP Server)
npm run php

# Terminal 2 - Start Frontend (React)
npm run dev
```

**Option 2: Manual Start**
```bash
# Terminal 1 - Start Backend
cd backend
./start-php-server.sh

# Terminal 2 - Start Frontend
npm run dev
```

The application will be available at:
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:8000

## Features

### 🔐 Authentication
- Email and password authentication
- Phone number authentication with SMS verification
- Secure user registration and login
- Protected routes for authenticated users

### 🧾 Digital Billing
- Create professional digital bills with customer information
- Add multiple gold items with weight and price details
- Automatic calculation of total weight and price
- Cloud storage with Firebase Firestore

### 📱 QR Code Integration
- Generate unique QR codes for each receipt
- QR codes contain bill information for easy scanning
- Quick access to purchase details via QR scan

### �� Customer Management
- Track customer purchase history
- Search customers by phone number
- View total gold purchased by each customer
- Calculate customer lifetime value

### 📊 Business Analytics
- View all your bills in one place
- Track total revenue and gold sold
- Monitor business performance
- Export and print capabilities

## Getting Started

### Prerequisites
- Node.js (version 14 or higher)
- npm or yarn package manager
- Firebase account

### Firebase Setup

1. **Create a Firebase Project**
   - Go to [Firebase Console](https://console.firebase.google.com/)
   - Click "Create a project"
   - Follow the setup wizard

2. **Enable Authentication**
   - In Firebase Console, go to Authentication → Sign-in method
   - Enable "Email/Password" provider
   - Enable "Phone" provider (optional, for SMS authentication)

3. **Create Firestore Database**
   - Go to Firestore Database
   - Click "Create database"
   - Choose "Start in test mode" for development
   - Select a location for your database

4. **Get Firebase Configuration**
   - Go to Project Settings → General
   - Scroll down to "Your apps"
   - Click "Add app" → Web app
   - Register your app and copy the config object

5. **Configure the App**
   - Open `src/config/firebase.ts`
   - Replace the placeholder config with your actual Firebase config:

```typescript
const firebaseConfig = {
  apiKey: "your-actual-api-key",
  authDomain: "your-project-id.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project-id.appspot.com",
  messagingSenderId: "your-sender-id",
  appId: "your-app-id"
};
```

### Installation

1. Clone or download the project
2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure Firebase (see Firebase Setup above)

4. Start the development server:
   ```bash
   npm run dev
   ```

5. Open your browser and navigate to `http://localhost:5173`

## Usage

### Getting Started
1. **Sign Up**: Create an account using email/password or phone number
2. **Login**: Access your account securely
3. **Create Bills**: Start generating digital receipts for your customers

### Creating a New Bill
1. Click "New Bill" in the navigation
2. Enter customer name and phone number
3. Add gold items with details:
   - Item name (e.g., Gold Ring, Necklace)
   - Weight in grams
   - Price
4. Add multiple items using "Add Another Item"
5. Review the total weight and price
6. Click "Generate Receipt"

### Customer Lookup
1. **QR Code Scan**: Go to "Scan QR" → Paste QR code data
2. **Phone Search**: Enter customer phone number to find all their purchases
3. View complete purchase history and analytics

### Managing Your Business
- **My Bills**: View all your bills with summary statistics
- **Customer Analytics**: Track customer purchase patterns
- **Revenue Tracking**: Monitor total sales and gold sold

## Technology Stack

- **Frontend**: React 18 with TypeScript
- **Authentication**: Firebase Auth
- **Database**: Firebase Firestore
- **Routing**: React Router DOM
- **QR Codes**: qrcode.react
- **Build Tool**: Vite
- **Styling**: CSS3
- **State Management**: React Context API

## Project Structure

```
src/
├── components/
│   ├── Header.tsx          # Navigation with auth
│   ├── Home.tsx           # Landing page
│   ├── Login.tsx          # Login form
│   ├── SignUp.tsx         # Registration form
│   ├── NewBill.tsx        # Bill creation form
│   ├── Receipt.tsx        # Receipt display with QR
│   ├── ScanQR.tsx         # QR scanning and search
│   ├── MyBills.tsx        # User's bills dashboard
│   └── PrivateRoute.tsx   # Route protection
├── contexts/
│   └── AuthContext.tsx    # Authentication context
├── services/
│   └── billService.ts     # Firebase database operations
├── config/
│   └── firebase.ts        # Firebase configuration
├── types/
│   └── firebase.d.ts      # TypeScript declarations
├── App.tsx                # Main app with routing
└── main.tsx              # Entry point
```

## Security Rules

For production, update your Firestore security rules:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can only access their own bills
    match /bills/{billId} {
      allow read, write: if request.auth != null && request.auth.uid == resource.data.userId;
    }
    
    // Users can access their own user profile
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

## Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

### Adding New Features

The application is designed to be easily extensible:

- **Add new bill fields**: Update the Bill interface in `billService.ts`
- **New authentication methods**: Extend Login/SignUp components
- **Additional analytics**: Create new components and Firebase queries
- **Custom styling**: Modify `App.css` or add component-specific styles

## Deployment

### Firebase Hosting

1. Install Firebase CLI:
   ```bash
   npm install -g firebase-tools
   ```

2. Login to Firebase:
   ```bash
   firebase login
   ```

3. Initialize hosting:
   ```bash
   firebase init hosting
   ```

4. Build and deploy:
   ```bash
   npm run build
   firebase deploy
   ```

### Other Platforms

The built application can be deployed to:
- Vercel
- Netlify
- AWS S3 + CloudFront
- Any static hosting service

## Production Considerations

- **Security Rules**: Implement proper Firestore security rules
- **Environment Variables**: Use environment variables for Firebase config
- **Error Handling**: Add comprehensive error boundaries
- **Performance**: Implement pagination for large datasets
- **Backup**: Set up automated database backups
- **Monitoring**: Add Firebase Analytics and Crashlytics
- **Internationalization**: Add multi-language support

## Support

For setup help or feature requests:
1. Check the Firebase documentation
2. Review the code comments and TypeScript interfaces
3. Test with sample data before production use

## License

This project is created for educational and business use.
