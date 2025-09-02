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

export const joinShopWithCode = async (inviteCode, userId) => {
  try {
    // Find shop with matching invite code
    const shopsRef = collection(db, 'shops');
    const q = query(shopsRef, where('inviteCode', '==', inviteCode));
    const querySnapshot = await getDocs(q);
    
    if (querySnapshot.empty) {
      throw new Error('Invalid invitation code');
    }
    
    const shopDoc = querySnapshot.docs[0];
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
  } catch (error) {
    console.error('Error joining shop:', error);
    throw error;
  }
};

export const getShopByUser = async (userId) => {
  try {
    // First check if user owns a shop
    const ownedShop = await getShopByOwner(userId);
    if (ownedShop) {
      return ownedShop;
    }
    
    // Then check if user is an employee
    const shopsRef = collection(db, 'shops');
    const q = query(shopsRef, where('employees', 'array-contains', userId));
    const querySnapshot = await getDocs(q);
    
    if (!querySnapshot.empty) {
      const shopDoc = querySnapshot.docs[0];
      return { id: shopDoc.id, ...shopDoc.data() };
    }
    
    return null;
  } catch (error) {
    console.error('Error getting shop by user:', error);
    throw error;
  }
};
