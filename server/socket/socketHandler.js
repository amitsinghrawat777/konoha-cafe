const jwt = require('jsonwebtoken');

const socketHandler = (io) => {
  // Socket Authentication Middleware
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error('Authentication error: Token missing'));
    }
    jwt.verify(token, process.env.JWT_ACCESS_SECRET || 'secret', (err, decoded) => {
      if (err) return next(new Error('Authentication error: Token invalid or expired'));
      socket.user = decoded; // Attach user info (id, role) to the socket
      next();
    });
  });

  io.on('connection', (socket) => {
    console.log(`Client authenticated and connected: ${socket.id} (User: ${socket.user.id}, Role: ${socket.user.role})`);

    socket.on('join-dashboard', () => {
      // Basic RBAC check for sockets (optional but good)
      if (['admin', 'counter'].includes(socket.user.role)) {
        socket.join('dashboard');
        console.log(`Dashboard joined: ${socket.id}`);
      } else {
        socket.emit('error', 'Unauthorized: Dashboard access denied');
      }
    });

    socket.on('join-kitchen', () => {
      if (['admin', 'counter', 'chef'].includes(socket.user.role)) {
        socket.join('kitchen');
        console.log(`Kitchen joined: ${socket.id}`);
      } else {
        socket.emit('error', 'Unauthorized: Kitchen access denied');
      }
    });

    // Itadaki — customer joins their table room for live updates
    // Assuming table app has a generic 'table' role or specific token if it's external,
    // or if waitstaff also join tables to listen for updates.
    socket.on('join-table', (tableNumber) => {
      socket.join(`table-${tableNumber}`);
      console.log(`Table ${tableNumber} joined: ${socket.id}`);
    });

    socket.on('update-order-item-status', (data) => {
      if (['admin', 'counter', 'chef', 'waiter'].includes(socket.user.role)) {
        io.emit('orderItemStatusChanged', data);
      }
    });

    socket.on('table-call-waiter', (data) => {
      io.emit('waiterCalled', data);
    });

    socket.on('disconnect', () => {
      console.log(`Client disconnected: ${socket.id}`);
    });
  });
};

module.exports = socketHandler;
