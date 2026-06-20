const Comment = require('../models/Comment');
const Task = require('../models/Task');
const { createNotification } = require('../services/notificationService');

// @route POST /api/comments
exports.createComment = async (req, res) => {
  try {
    const { content, taskId } = req.body;

    const task = await Task.findById(taskId).populate('assignees', '_id');
    if (!task) return res.status(404).json({ success: false, message: 'Task not found.' });

    const comment = await Comment.create({
      content,
      task: taskId,
      author: req.user._id,
    });

    task.comments.push(comment._id);
    await task.save();

    const populated = await Comment.findById(comment._id)
      .populate('author', 'name email avatar');

    // Notify assignees
    for (const assignee of task.assignees) {
      if (assignee._id.toString() !== req.user._id.toString()) {
        await createNotification({
          recipient: assignee._id,
          sender: req.user._id,
          type: 'task_comment',
          title: 'New Comment',
          message: `${req.user.name} commented on "${task.title}"`,
          link: `/projects/${task.project}/tasks/${taskId}`,
          relatedTask: taskId,
          relatedProject: task.project,
        }, req.app.get('io'));
      }
    }

    const io = req.app.get('io');
    io.to(`task:${taskId}`).emit('comment:new', populated);

    res.status(201).json({ success: true, comment: populated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route PUT /api/comments/:id
exports.updateComment = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) return res.status(404).json({ success: false, message: 'Comment not found.' });
    if (comment.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    comment.content = req.body.content;
    comment.isEdited = true;
    await comment.save();

    const populated = await Comment.findById(comment._id).populate('author', 'name email avatar');

    const io = req.app.get('io');
    io.to(`task:${comment.task}`).emit('comment:updated', populated);

    res.json({ success: true, comment: populated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route DELETE /api/comments/:id
exports.deleteComment = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) return res.status(404).json({ success: false, message: 'Comment not found.' });
    if (comment.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    await Task.findByIdAndUpdate(comment.task, { $pull: { comments: comment._id } });
    await comment.deleteOne();

    const io = req.app.get('io');
    io.to(`task:${comment.task}`).emit('comment:deleted', { commentId: req.params.id });

    res.json({ success: true, message: 'Comment deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
