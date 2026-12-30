import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext.jsx';

const RealtimeContext = createContext(null);
const SOCKET_PATH = '/api/socket.io';

function socketOrigin() {
  const baseUrl = import.meta.env.VITE_API_BASE_URL;
  if (!baseUrl || !/^https?:\/\//i.test(baseUrl)) return undefined;
  try { return new URL(baseUrl).origin; }
  catch { return undefined; }
}

export function RealtimeProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const [socket, setSocket] = useState(null);
  const [status, setStatus] = useState('idle');

  useEffect(() => {
    if (authLoading) return undefined;
    if (!user) {
      setSocket(null);
      setStatus('idle');
      return undefined;
    }

    const connection = io(socketOrigin(), {
      path: SOCKET_PATH,
      withCredentials: true,
      autoConnect: false,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 500,
      reconnectionDelayMax: 5000,
    });
    setSocket(connection);
    setStatus('connecting');
    connection.on('connect', () => setStatus('connected'));
    connection.on('disconnect', () => setStatus('connecting'));
    connection.on('connect_error', () => setStatus('unavailable'));
    connection.connect();

    return () => {
      connection.removeAllListeners();
      connection.disconnect();
      setSocket((current) => current === connection ? null : current);
      setStatus('idle');
    };
  }, [authLoading, user?.id]);

  const value = useMemo(() => ({ socket, status }), [socket, status]);
  return <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>;
}

export function useRealtime() {
  const context = useContext(RealtimeContext);
  if (!context) throw new Error('useRealtime must be used inside RealtimeProvider.');
  return context;
}
