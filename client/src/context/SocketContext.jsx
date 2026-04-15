import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import config from '../config/env';
import { getAccessToken } from '../utils/api';
import { useAuth } from './AuthContext';

const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const { user } = useAuth(); // Connect when user auth state is valid

  useEffect(() => {
    const token = getAccessToken();
    if (!token) return;

    const s = io(config.socketUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    s.on('connect', () => {
      setConnected(true);
      s.emit('join-dashboard');
    });

    s.on('disconnect', () => setConnected(false));
    s.on('connect_error', (err) => console.error('Socket connect error:', err.message));

    setSocket(s);
    return () => s.disconnect();
  }, [user]);

  return (
    <SocketContext.Provider value={{ socket, connected }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
