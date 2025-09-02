<!-- Use this file to provide workspace-specific custom instructions to Copilot. For more details, visit https://code.visualstudio.com/docs/copilot/copilot-customization#_use-a-githubcopilotinstructionsmd-file -->

# Gold Shop Management System with Firebase

This is a React + TypeScript application for managing a gold shop's billing system with Firebase backend.

## Key Features
- Firebase Authentication (Email/Password and Phone/SMS)
- Create digital bills with customer information and gold item details
- Firebase Firestore for cloud data storage
- Generate QR codes on receipts for easy customer tracking
- Scan QR codes to view customer purchase history
- Search customers by phone number
- Track gold weight, prices, and customer purchase patterns
- Print receipts for customers
- Business analytics and revenue tracking

## Project Structure
- `/src/components/` - React components for different pages
  - `Header.tsx` - Navigation component with authentication
  - `Home.tsx` - Landing page with feature overview
  - `Login.tsx` - Email and phone authentication
  - `SignUp.tsx` - User registration with email and phone
  - `NewBill.tsx` - Form for creating new bills (Firebase integrated)
  - `Receipt.tsx` - Display receipt with QR code (Firebase integrated)
  - `ScanQR.tsx` - QR code scanning and customer history (Firebase integrated)
  - `MyBills.tsx` - User's bills dashboard
  - `PrivateRoute.tsx` - Route protection for authenticated users
- `/src/contexts/` - React contexts
  - `AuthContext.tsx` - Authentication state management
- `/src/services/` - Firebase service functions
  - `billService.ts` - Firestore database operations
- `/src/config/` - Configuration files
  - `firebase.ts` - Firebase configuration and initialization

## Authentication
- Uses Firebase Auth for secure user management
- Supports email/password and phone/SMS authentication
- Protected routes require authentication
- User state managed through React Context

## Data Storage
- Firebase Firestore for real-time cloud database
- Secure data access with user-specific queries
- Bills are tied to authenticated users
- Customer search and history tracking

## Technologies Used
- React 18 with TypeScript
- Firebase (Auth + Firestore)
- React Router for navigation
- QRCode.react for QR code generation
- CSS for styling
- Vite for build tooling

## Development Guidelines
- Use TypeScript interfaces for type safety
- Follow React functional component patterns
- Use Firebase services for all data operations
- Implement proper error handling for Firebase operations
- Use React Context for authentication state
- Use CSS classes for styling (no CSS-in-JS)
- Implement responsive design principles
- Handle loading states for async operations

## Firebase Configuration
- The app requires Firebase configuration in `src/config/firebase.ts`
- Authentication providers must be enabled in Firebase Console
- Firestore database must be created and configured
- Security rules should be implemented for production

## Security
- All routes with sensitive data are protected
- Users can only access their own bills
- Firebase security rules enforce data access control
- Authentication state is managed securely through Firebase Auth
