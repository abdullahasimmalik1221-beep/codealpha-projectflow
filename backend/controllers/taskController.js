const Task = require('../models/Task');
const Board = require('../models/Board');
const Project = require('../models/Project');
const { createNotification } = require('../services/notificationService');

// @route GET /api/tasks/:id
exports.getTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('assignees', 'name email avatar')
      .populate('createdBy', 'name email avatar')
      .populate({
        path: 'comments',
        populate: { path: 'author', select: 'name email avatar' },
        options: { sort: { createdAt: 1 } },
      });

    if (!task) return res.status(404).json({ success: false, message: 'Task not found.' });
    res.json({ success: true, task });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route POST /api/tasks
exports.createTask = async (req, res) => {
  try {
    const { title, description, boardId, projectId, priority, dueDate, labels } = req.body;

    const board = await Board.findById(boardId);
    if (!board) return res.status(404).json({ success: false, message: 'Board not found.' });

    const task = await Task.create({
      title,
      description,
      board: boardId,
      project: projectId,
      priority: priority || 'medium',
      dueDate,
      labels,
      createdBy: req.user._id,
      position: board.tasks.length,
    });

    board.tasks.push(task._id);
    await board.save();

    const populated = await Task.findById(task._id)
      .populate('assignees', 'name email avatar')
      .populate('createdBy', 'name email avatar');

    const io = req.app.get('io');
    io.to(`project:${projectId}`).emit('task:created', { task: populated, boardId });

    res.status(201).json({ success: true, task: populated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route PUT /api/tasks/:id
exports.updateTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ success: false, message: 'Task not found.' });

    const oldStatus = task.status;
    const updated = await Task.findByIdAndUpdate(req.params.id, req.body, { new: true })
      .populate('assignees', 'name email avatar')
      .populate('createdBy', 'name email avatar');

    // Notify on status change
    if (req.body.status && req.body.status !== oldStatus) {
      for (const assigneeId of updated.assignees) {
        if (assigneeId._id.toString() !== req.user._id.toString()) {
          await createNotification({
            recipient: assigneeId._id,
            sender: req.user._id,
            type: 'task_status_changed',
            title: 'Task Status Updated',
            message: `"${updated.title}" moved to ${req.body.status.replace('_', ' ')}`,
            link: `/projects/${updated.project}/tasks/${updated._id}`,
            relatedTask: updated._id,
            relatedProject: updated.project,
          }, req.app.get('io'));
        }
      }
    }

    const io = req.app.get('io');
    io.to(`project:${updated.project}`).emit('task:updated', updated);

    res.json({ success: true, task: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route DELETE /api/tasks/:id
exports.deleteTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ success: false, message: 'Task not found.' });

    await Board.findByIdAndUpdate(task.board, { $pull: { tasks: task._id } });
    await task.deleteOne();

    const io = req.app.get('io');
    io.to(`project:${task.project}`).emit('task:deleted', {
      taskId: req.params.id,
      boardId: task.board,
    });

    res.json({ success: true, message: 'Task deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route POST /api/tasks/:id/assign
exports.assignTask = async (req, res) => {
  try {
    const { userIds } = req.body;
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ success: false, message: 'Task not found.' });

    const prevAssignees = task.assignees.map(id => id.toString());
    task.assignees = userIds;
    await task.save();

    const newAssignees = userIds.filter(id => !prevAssignees.includes(id));

    for (const userId of newAssignees) {
      if (userId !== req.user._id.toString()) {
        await createNotification({
          recipient: userId,
          sender: req.user._id,
          type: 'task_assigned',
          title: 'Task Assigned',
          message: `${req.user.name} assigned you to "${task.title}"`,
          link: `/projects/${task.project}/tasks/${task._id}`,
          relatedTask: task._id,
          relatedProject: task.project,
        }, req.app.get('io'));
      }
    }

    const updated = await Task.findById(task._id)
      .populate('assignees', 'name email avatar')
      .populate('createdBy', 'name email avatar');

    const io = req.app.get('io');
    io.to(`project:${task.project}`).emit('task:updated', updated);

    res.json({ success: true, task: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route PUT /api/tasks/:id/move
exports.moveTask = async (req, res) => {
  try {
    const { fromBoardId, toBoardId, position } = req.body;
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ success: false, message: 'Task not found.' });

    if (fromBoardId !== toBoardId) {
      await Board.findByIdAndUpdate(fromBoardId, { $pull: { tasks: task._id } });
      await Board.findByIdAndUpdate(toBoardId, { $push: { tasks: task._id } });
      task.board = toBoardId;
    }
    task.position = position;
    await task.save();

    const updated = await Task.findById(task._id)
      .populate('assignees', 'name email avatar')
      .populate('createdBy', 'name email avatar');

    const io = req.app.get('io');
    io.to(`project:${task.project}`).emit('task:moved', {
      task: updated,
      fromBoardId,
      toBoardId,
    });

    res.json({ success: true, task: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
