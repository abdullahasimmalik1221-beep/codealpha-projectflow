const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Project name is required'],
    trim: true,
    maxlength: 100,
  },
  description: {
    type: String,
    trim: true,
    maxlength: 500,
  },
  color: {
    type: String,
    default: '#6366f1',
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  members: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    role: {
      type: String,
      enum: ['admin', 'member', 'viewer'],
      default: 'member',
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
  }],
  boards: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Board',
  }],
  status: {
    type: String,
    enum: ['active', 'archived', 'completed'],
    default: 'active',
  },
  dueDate: Date,
}, { timestamps: true });

// Add owner to members on create
projectSchema.pre('save', function (next) {
  if (this.isNew) {
    const ownerIsMember = this.members.some(
      m => m.user && m.user.toString() === this.owner.toString()
    );
    if (!ownerIsMember) {
      this.members.push({ user: this.owner, role: 'admin' });
    }
  }
  next();
});

module.exports = mongoose.model('Project', projectSchema);
