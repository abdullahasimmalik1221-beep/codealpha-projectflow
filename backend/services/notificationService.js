const Notification = require('../models/Notification');

exports.createNotification = async (data, io) => {
  try {
    const notification = await Notification.create(data);
    const populated = await Notification.findById(notification._id)
      .populate('sender', 'name avatar');

    if (io) {
      io.to(`user:${data.recipient}`).emit('notification:new', populated);
    }

    return populated;
  } catch (err) {
    console.error('Notification error:', err);
  }
};
