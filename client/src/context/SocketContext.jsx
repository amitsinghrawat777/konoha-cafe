import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import config from '../config/env';

const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const s = io(config.socketUrl, {
      auth: { token: localStorage.getItem('serveos_token') },
      transports: ['websocket', 'polling'],
    });

    s.on('connect', () => {
      setConnected(true);
      s.emit('join-dashboard');
    });

    s.on('disconnect', () => setConnected(false));

    setSocket(s);
    return () => s.disconnect();
  }, []);

  return (
    <SocketContext.Provider value={{ socket, connected }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
