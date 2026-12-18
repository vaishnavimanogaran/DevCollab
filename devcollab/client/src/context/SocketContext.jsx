import { createContext, useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import { getToken } from '../services/api.js';
import { useAuth } from '../hooks/useAuth.js';

export const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    if (!user || !getToken()) {
      setSocket(null);
      return undefined;
    }

    const connection = io(import.meta.env.VITE_SOCKET_URL || undefined, {
      auth: { token: getToken() },
      autoConnect: true,
    });
    setSocket(connection);
    return () => {
      connection.disconnect();
      setSocket(null);
    };
  }, [user]);

  const value = useMemo(() => ({ socket }), [socket]);
  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}
