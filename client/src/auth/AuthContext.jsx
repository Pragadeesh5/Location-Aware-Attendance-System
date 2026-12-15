import { createContext, useContext, useEffect, useState } from 'react';
import { api, errorMessage } from '../api/index.js';
const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  async function refresh() {
    setLoading(true);
    setError('');
    try { setUser((await api.get('/auth/me')).data.data); }
    catch (failure) {
      if (failure.response?.status !== 401) setError(errorMessage(failure));
      setUser(null);
    } finally { setLoading(false); }
  }
  useEffect(() => {
    refresh();
    const expired = () => setUser(null);
    window.addEventListener('attendance:expired', expired);
    return () => window.removeEventListener('attendance:expired', expired);
  }, []);
  async function submit(path, input) {
    const response = await api.post(path, input);
    setUser(response.data.data);
  }
  async function logout() {
    await api.post('/auth/logout');
    setUser(null);
  }
  return <AuthContext.Provider value={{ user, loading, error, refresh, submit, logout }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
