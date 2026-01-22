import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  updateProfile
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';

// User roles
export const USER_ROLES = {
  AUTHOR: 'author',
  EDITOR: 'editor',
  ADMIN: 'admin'
};

// Sign in with email and password
export const signIn = async (email, password) => {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    
    // Get user role from Firestore
    const userDoc = await getDoc(doc(db, 'users', user.uid));
    const userData = userDoc.data();
    
    return {
      user,
      role: userData?.role || USER_ROLES.AUTHOR
    };
  } catch (error) {
    throw error;
  }
};

// Create new user account
export const signUp = async (email, password, userData) => {
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    
    // Update user profile
    await updateProfile(user, {
      displayName: userData.name
    });
    
    // Save user data to Firestore
    await setDoc(doc(db, 'users', user.uid), {
      email: user.email,
      name: userData.name,
      role: userData.role || USER_ROLES.AUTHOR,
      institution: userData.institution || '',
      createdAt: new Date(),
      updatedAt: new Date()
    });
    
    return {
      user,
      role: userData.role || USER_ROLES.AUTHOR
    };
  } catch (error) {
    throw error;
  }
};

// Sign out
export const signOutUser = async () => {
  try {
    await signOut(auth);
  } catch (error) {
    throw error;
  }
};

// Listen to auth state changes
export const onAuthStateChange = (callback) => {
  return onAuthStateChanged(auth, async (user) => {
    if (user) {
      // Get user role from Firestore
      try {
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        const userData = userDoc.data();
        callback({
          user,
          role: userData?.role || USER_ROLES.AUTHOR
        });
      } catch (error) {
        console.error('Error getting user data:', error);
        callback({ user, role: USER_ROLES.AUTHOR });
      }
    } else {
      callback(null);
    }
  });
};

// Get current user
export const getCurrentUser = () => {
  return auth.currentUser;
};

