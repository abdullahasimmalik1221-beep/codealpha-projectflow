const jwt = require('jsonwebtoken');
const User = require('../models/User');

exports.socketHandler = (io) => {
  // Auth middleware for sockets
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) return next(new Error('Authentication error'));

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id);
      if (!user) return next(new Error('User not found'));

      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', async (socket) => {
    const userId = socket.user._id.toString();
    console.log(`🔌 User connected: ${socket.user.name} (${userId})`);

    // Join personal room for notifications
    socket.join(`user:${userId}`);

    // Update user online status
    await User.findByIdAndUpdate(userId, { isOnline: true });
    io.emit('user:online', { userId, isOnline: true });

    // Join a project room
    socket.on('join:project', (projectId) => {
      socket.join(`project:${projectId}`);
      console.log(`${socket.user.name} joined project:${projectId}`);
    });

    // Leave a project room
    socket.on('leave:project', (projectId) => {
      socket.leave(`project:${projectId}`);
    });

    // Join task room (for real-time comments)
    socket.on('join:task', (taskId) => {
      socket.join(`task:${taskId}`);
    });

    socket.on('leave:task', (taskId) => {
      socket.leave(`task:${taskId}`);
    });

    // Typing indicator
    socket.on('typing:start', ({ taskId }) => {
      socket.to(`task:${taskId}`).emit('user:typing', {
        userId,
        name: socket.user.name,
        taskId,
      });
    });

    socket.on('typing:stop', ({ taskId }) => {
      socket.to(`task:${taskId}`).emit('user:stopped_typing', { userId, taskId });
    });

    // Disconnect
    socket.on('disconnect', async () => {
      console.log(`🔴 User disconnected: ${socket.user.name}`);
      await User.findByIdAndUpdate(userId, { isOnline: false });
      io.emit('user:online', { userId, isOnline: false });
    });
  });
};
