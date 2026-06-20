const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  type: {
    type: String,
    enum: [
      'task_assigned',
      'task_comment',
      'task_status_changed',
      'project_invite',
      'task_due_soon',
      'mention',
    ],
    required: true,
  },
  title: String,
  message: {
    type: String,
    required: true,
  },
  link: String,
  isRead: {
    type: Boolean,
    default: false,
  },
  relatedTask: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task',
  },
  relatedProject: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
  },
}, { timestamps: true });

module.exports = mongoose.model('Notification', notificationSchema);
