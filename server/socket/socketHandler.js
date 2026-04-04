const socketHandler = (io) => {
  io.on('connection', (socket) => {
    console.log(`Client connected: ${socket.id}`);

    socket.on('join-dashboard', () => {
      socket.join('dashboard');
      console.log(`Dashboard joined: ${socket.id}`);
    });

    socket.on('join-kitchen', () => {
      socket.join('kitchen');
      console.log(`Kitchen joined: ${socket.id}`);
    });

    // Itadaki — customer joins their table room for live updates
    socket.on('join-table', (tableNumber) => {
      socket.join(`table-${tableNumber}`);
      console.log(`Table ${tableNumber} joined by customer: ${socket.id}`);
    });

    socket.on('update-order-item-status', (data) => {
      io.emit('orderItemStatusChanged', data);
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
