import { 
  collection, 
  addDoc, 
  getDocs, 
  doc, 
  getDoc, 
  updateDoc,
  query, 
  where,
  Timestamp
} from 'firebase/firestore';
import { db } from '../config/firebase';

export const createShop = async (shopData) => {
  try {
    const shop = {
      ...shopData,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now()
    };
    
    const docRef = await addDoc(collection(db, 'shops'), shop);
    return { id: docRef.id, ...shop };
  } catch (error) {
    console.error('Error creating shop:', error);
    throw error;
  }
};

export const getShopById = async (shopId) => {
  try {
    const shopRef = doc(db, 'shops', shopId);
    const shopSnap = await getDoc(shopRef);
    
    if (shopSnap.exists()) {
      return { id: shopSnap.id, ...shopSnap.data() };
    } else {
      throw new Error('Shop not found');
    }
  } catch (error) {
    console.error('Error getting shop:', error);
    throw error;
  }
};

export const getShopByOwner = async (ownerId) => {
  try {
    console.log('Searching for shop with ownerId:', ownerId);
    const shopsRef = collection(db, 'shops');
    const q = query(shopsRef, where('ownerId', '==', ownerId));
    
    const querySnapshot = await getDocs(q);
    console.log('Shop query result - docs found:', querySnapshot.size);
    
    if (!querySnapshot.empty) {
      const shopDoc = querySnapshot.docs[0];
      const shopData = { id: shopDoc.id, ...shopDoc.data() };
      console.log('Shop found:', shopData);
      return shopData;
    }
    
    console.log('No shop found for ownerId:', ownerId);
    return null;
  } catch (error) {
    console.error('Error getting shop by owner:', error);
    throw error;
  }
};

export const updateShop = async (shopId, updates) => {
  try {
    const shopRef = doc(db, 'shops', shopId);
    await updateDoc(shopRef, {
      ...updates,
      updatedAt: Timestamp.now()
    });
  } catch (error) {
    console.error('Error updating shop:', error);
    throw error;
  }
};

// Generate a random invite code
const generateRandomCode = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

export const generateInviteCode = async (shopId) => {
  try {
    const inviteCode = generateRandomCode();
    const shopRef = doc(db, 'shops', shopId);
    
    // Add invite code to shop document with expiration (24 hours)
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24);
    
    await updateDoc(shopRef, {
      inviteCode,
      inviteCodeExpiresAt: Timestamp.fromDate(expiresAt),
      updatedAt: Timestamp.now()
    });
    
    return inviteCode;
  } catch (error) {
    console.error('Error generating invite code:', error);
    throw error;
  }
};

export const joinShopWithCode = async (code, userId) => {
  try {
    console.log('Attempting to join shop with code:', code);
    
    // First try to join with shop invite code
    const shopsRef = collection(db, 'shops');
    const shopQuery = query(shopsRef, where('inviteCode', '==', code));
    const shopSnapshot = await getDocs(shopQuery);
    
    if (!shopSnapshot.empty) {
      // Handle regular shop invite code
      const shopDoc = shopSnapshot.docs[0];
      const shopData = shopDoc.data();
      
      // Check if invite code is still valid
      const now = new Date();
      const expiresAt = shopData.inviteCodeExpiresAt?.toDate();
      
      if (expiresAt && now > expiresAt) {
        throw new Error('Invitation code has expired');
      }
      
      // Add user as employee to shop
      const employees = shopData.employees || [];
      if (!employees.includes(userId)) {
        employees.push(userId);
        await updateDoc(doc(db, 'shops', shopDoc.id), {
          employees,
          updatedAt: Timestamp.now()
        });
      }
      
      return { id: shopDoc.id, ...shopData };
    }
    
    // If not a shop code, try employee token
    if (code.startsWith('EMP-')) {
      return await joinShopWithEmployeeToken(code, userId);
    }
    
    // Try as shop code (legacy support)
    const shopCodeQuery = query(shopsRef, where('shopCode', '==', code));
    const shopCodeSnapshot = await getDocs(shopCodeQuery);
    
    if (!shopCodeSnapshot.empty) {
      const shopDoc = shopCodeSnapshot.docs[0];
      const shopData = shopDoc.data();
      
      // Add user as employee to shop
      const employees = shopData.employees || [];
      if (!employees.includes(userId)) {
        employees.push(userId);
        await updateDoc(doc(db, 'shops', shopDoc.id), {
          employees,
          updatedAt: Timestamp.now()
        });
      }
      
      return { id: shopDoc.id, ...shopData };
    }
    
    throw new Error('Invalid invitation code or employee token');
  } catch (error) {
    console.error('Error joining shop:', error);
    throw error;
  }
};

export const getShopByUser = async (userId) => {
  try {
    console.log('getShopByUser called with userId:', userId);
    
    // First check if user owns a shop
    const ownedShop = await getShopByOwner(userId);
    if (ownedShop) {
      console.log('User owns shop:', ownedShop.id);
      return ownedShop;
    }
    
    console.log('User does not own a shop, checking if they are an employee...');
    
    // Then check if user is an employee
    const shopsRef = collection(db, 'shops');
    const q = query(shopsRef, where('employees', 'array-contains', userId));
    const querySnapshot = await getDocs(q);
    
    console.log('Employee query result - docs found:', querySnapshot.size);
    
    if (!querySnapshot.empty) {
      const shopDoc = querySnapshot.docs[0];
      const shopData = shopDoc.data();
      
      console.log('Shop found for employee:', shopDoc.id);
      console.log('Shop data employeesWithPermissions:', shopData.employeesWithPermissions);
      
      // Get user's permissions
      const employeeData = shopData.employeesWithPermissions?.find(emp => emp.userId === userId);
      console.log('Employee data found:', employeeData);
      
      const userPermissions = employeeData ? employeeData.permissions : [];
      console.log('User permissions extracted:', userPermissions);
      
      return { 
        id: shopDoc.id, 
        ...shopData, 
        userPermissions 
      };
    }
    
    console.log('No shop found for user as employee');
    return null;
  } catch (error) {
    console.error('Error getting shop by user:', error);
    throw error;
  }
};

// New function to handle employee tokens
export const joinShopWithEmployeeToken = async (token, userId) => {
  try {
    console.log('joinShopWithEmployeeToken called with token:', token, 'userId:', userId);
    
    // Search for shop owner with this employee token
    const ownersRef = collection(db, 'shopOwners');
    const ownersSnapshot = await getDocs(ownersRef);
    console.log('Found', ownersSnapshot.size, 'shop owners to check');
    
    let matchingOwner = null;
    let matchingToken = null;
    
    for (const ownerDoc of ownersSnapshot.docs) {
      const ownerData = ownerDoc.data();
      console.log('Checking owner:', ownerDoc.id, 'with tokens:', ownerData.employeeTokens?.length || 0);
      
      const employeeToken = ownerData.employeeTokens?.find(t => {
        console.log('Comparing token:', t.token, 'with:', token, 'isActive:', t.isActive, 'usedBy:', t.usedBy);
        return t.token === token && t.isActive && !t.usedBy;
      });
      
      if (employeeToken) {
        console.log('Found matching token:', employeeToken);
        matchingOwner = { id: ownerDoc.id, ...ownerData };
        matchingToken = employeeToken;
        break;
      }
    }
    
    if (!matchingOwner || !matchingToken) {
      console.log('No matching owner or token found');
      throw new Error('Invalid or inactive employee token');
    }
    
    console.log('Found matching owner:', matchingOwner.id);
    
    // Mark token as used
    const updatedTokens = matchingOwner.employeeTokens.map(t => 
      t.token === token ? { ...t, usedBy: userId, usedAt: Timestamp.now() } : t
    );
    
    await updateDoc(doc(db, 'shopOwners', matchingOwner.id), {
      employeeTokens: updatedTokens,
      updatedAt: Timestamp.now()
    });
    
    console.log('Token marked as used');
    
    // Get the shop record - find shop owned by this owner
    const shopsRef = collection(db, 'shops');
    const shopQuery = query(shopsRef, where('ownerId', '==', matchingOwner.id));
    const shopSnapshot = await getDocs(shopQuery);
    
    console.log('Shop query returned', shopSnapshot.size, 'results');
    
    if (shopSnapshot.empty) {
      throw new Error('Shop not found for this owner');
    }
    
    const shopDoc = shopSnapshot.docs[0];
    const shopData = shopDoc.data();
    
    console.log('Found shop:', shopDoc.id);
    
    // Add user as employee to shop with permissions
    const employees = shopData.employees || [];
    const employeesWithPermissions = shopData.employeesWithPermissions || [];
    
    if (!employees.includes(userId)) {
      employees.push(userId);
    }
    
    // Store employee permissions
    const existingEmployeeIndex = employeesWithPermissions.findIndex(emp => emp.userId === userId);
    if (existingEmployeeIndex >= 0) {
      employeesWithPermissions[existingEmployeeIndex] = {
        userId,
        permissions: matchingToken.permissions,
        joinedAt: Timestamp.now(),
        tokenUsed: token
      };
    } else {
      employeesWithPermissions.push({
        userId,
        permissions: matchingToken.permissions,
        joinedAt: Timestamp.now(),
        tokenUsed: token
      });
    }
    
    console.log('Updating shop with employees and permissions');
    
    await updateDoc(doc(db, 'shops', shopDoc.id), {
      employees,
      employeesWithPermissions,
      updatedAt: Timestamp.now()
    });
    
    console.log('Employee successfully added to shop');
    
    return { 
      id: shopDoc.id, 
      ...shopData, 
      employees,
      employeesWithPermissions,
      userPermissions: matchingToken.permissions 
    };
  } catch (error) {
    console.error('Error joining shop with employee token:', error);
    throw error;
  }
};
