import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  signOut, 
  User as FirebaseUser 
} from 'firebase/auth';
import { auth, googleProvider } from './firebase';
import { User } from './types';
import { firebaseService } from './services/firebaseService';

interface AuthContextType {
  currentUser: FirebaseUser | null;
  userProfile: User | null;
  loading: boolean;
  login: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        try {
          // Fetch or create user profile
          let profile = await firebaseService.getUser(user.uid);
          if (!profile) {
            // Create default profile for first-time login
            profile = {
              id: user.uid,
              username: user.email?.split('@')[0] || user.uid,
              email: user.email || '',
              name: user.displayName || 'User',
              role: user.email === 'sonata2bit@gmail.com' ? 'HeadOfSector' : 'Technician',
              position: 'Staff',
              status: 'Active',
              avatar: user.photoURL || undefined
            };
            await firebaseService.saveUser(profile);
          }
          setUserProfile(profile);
        } catch (error) {
          console.error("Error fetching user profile:", error);
          // Fallback to a basic profile if fetching fails
          setUserProfile({
            id: user.uid,
            username: user.email?.split('@')[0] || user.uid,
            email: user.email || '',
            name: user.displayName || 'User',
            role: 'Technician',
            position: 'Staff',
            status: 'Active',
            avatar: user.photoURL || undefined
          });
        }
      } else {
        setUserProfile(null);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const login = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Login failed", error);
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout failed", error);
    }
  };

  return (
    <AuthContext.Provider value={{ currentUser, userProfile, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
