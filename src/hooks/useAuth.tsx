import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { UserProfile } from '@/src/types';
import { toast } from 'sonner';
import { mockDataService } from '@/src/lib/mockData';

interface AuthContextType {
  user: any | null;
  profile: UserProfile | null;
  loading: boolean;
  login: (email: string, pass: string) => Promise<{ error: any }>;
  signUp: (email: string, pass: string, metadata: { full_name: string; phone: string }) => Promise<{ error: any }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<any | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for existing session in mock data
    const currentUser = mockDataService.getCurrentUser();
    if (currentUser) {
      setUser({ id: currentUser.id, email: currentUser.email });
      setProfile(currentUser);
    }
    setLoading(false);
  }, []);

  const login = async (email: string, pass: string) => {
    setLoading(true);
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 800));

    const users = mockDataService.getUsers();
    
    // Check for admin/admin
    if (email === 'admin' && pass === 'admin') {
      const adminProfile = users.find(u => u.role === 'admin') || {
        id: 'admin-id',
        full_name: 'Administrador',
        email: 'admin',
        role: 'admin',
        created_at: new Date().toISOString()
      } as UserProfile;
      
      setUser({ id: adminProfile.id, email: adminProfile.email });
      setProfile(adminProfile);
      mockDataService.setCurrentUser(adminProfile);
      setLoading(false);
      return { error: null };
    }

    // Check if user exists
    const foundUser = users.find(u => u.email === email);
    if (foundUser) {
      setUser({ id: foundUser.id, email: foundUser.email });
      setProfile(foundUser);
      mockDataService.setCurrentUser(foundUser);
      setLoading(false);
      return { error: null };
    }

    // If not found, treat as a new common user (permissive prototype login)
    const newUser: UserProfile = {
      id: Math.random().toString(36).substring(2, 15),
      email,
      full_name: email.split('@')[0], // Use part of email as name
      role: 'user',
      created_at: new Date().toISOString()
    };

    mockDataService.addUser(newUser);
    setUser({ id: newUser.id, email: newUser.email });
    setProfile(newUser);
    mockDataService.setCurrentUser(newUser);

    setLoading(false);
    return { error: null };
  };

  const signUp = async (email: string, pass: string, metadata: { full_name: string; phone: string }) => {
    setLoading(true);
    await new Promise(resolve => setTimeout(resolve, 800));

    const newUser: UserProfile = {
      id: Math.random().toString(36).substring(2, 15),
      email,
      full_name: metadata.full_name,
      phone: metadata.phone,
      role: 'user',
      created_at: new Date().toISOString()
    };

    mockDataService.addUser(newUser);
    setUser({ id: newUser.id, email: newUser.email });
    setProfile(newUser);
    mockDataService.setCurrentUser(newUser);
    
    setLoading(false);
    return { error: null };
  };

  const logout = async () => {
    setUser(null);
    setProfile(null);
    mockDataService.setCurrentUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, login, signUp, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
