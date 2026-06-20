const Project = require('../models/Project');
const Board = require('../models/Board');
const Task = require('../models/Task');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { createNotification } = require('../services/notificationService');

// @route GET /api/projects
exports.getProjects = async (req, res) => {
  try {
    const projects = await Project.find({
      'members.user': req.user._id,
      status: { $ne: 'archived' },
    })
      .populate('owner', 'name email avatar')
      .populate('members.user', 'name email avatar')
      .sort('-updatedAt');

    res.json({ success: true, projects });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route POST /api/projects
exports.createProject = async (req, res) => {
  try {
    const { name, description, color, dueDate } = req.body;

    const project = await Project.create({
      name,
      description,
      color,
      dueDate,
      owner: req.user._id,
    });

    // Create default boards
    const defaultBoards = [
      { name: 'To Do', project: project._id, position: 0, color: '#f1f5f9' },
      { name: 'In Progress', project: project._id, position: 1, color: '#fef3c7' },
      { name: 'Done', project: project._id, position: 2, color: '#dcfce7' },
    ];

    const boards = await Board.insertMany(defaultBoards);
    project.boards = boards.map(b => b._id);
    await project.save();

    const populated = await Project.findById(project._id)
      .populate('owner', 'name email avatar')
      .populate('members.user', 'name email avatar')
      .populate('boards');

    res.status(201).json({ success: true, project: populated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route GET /api/projects/:id
exports.getProject = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('owner', 'name email avatar')
      .populate('members.user', 'name email avatar')
      .populate({
        path: 'boards',
        populate: {
          path: 'tasks',
          populate: [
            { path: 'assignees', select: 'name email avatar' },
            { path: 'createdBy', select: 'name email avatar' },
          ],
        },
      });

    if (!project) return res.status(404).json({ success: false, message: 'Project not found.' });

    const isMember = project.members.some(m => m.user._id.toString() === req.user._id.toString());
    if (!isMember) return res.status(403).json({ success: false, message: 'Access denied.' });

    res.json({ success: true, project });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route PUT /api/projects/:id
exports.updateProject = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ success: false, message: 'Project not found.' });
    if (project.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only owner can update project.' });
    }

    const updated = await Project.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    })
      .populate('owner', 'name email avatar')
      .populate('members.user', 'name email avatar');

    const io = req.app.get('io');
    io.to(`project:${req.params.id}`).emit('project:updated', updated);

    res.json({ success: true, project: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route DELETE /api/projects/:id
exports.deleteProject = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ success: false, message: 'Project not found.' });
    if (project.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only owner can delete project.' });
    }

    await Board.deleteMany({ project: req.params.id });
    await Task.deleteMany({ project: req.params.id });
    await project.deleteOne();

    res.json({ success: true, message: 'Project deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route POST /api/projects/:id/members
exports.addMember = async (req, res) => {
  try {
    const { userId, role = 'member' } = req.body;
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ success: false, message: 'Project not found.' });

    const isAdminOrOwner = project.owner.toString() === req.user._id.toString() ||
      project.members.some(m => m.user.toString() === req.user._id.toString() && m.role === 'admin');

    if (!isAdminOrOwner) return res.status(403).json({ success: false, message: 'Not authorized.' });

    const alreadyMember = project.members.some(m => m.user.toString() === userId);
    if (alreadyMember) return res.status(400).json({ success: false, message: 'User already a member.' });

    project.members.push({ user: userId, role });
    await project.save();

    await createNotification({
      recipient: userId,
      sender: req.user._id,
      type: 'project_invite',
      title: 'Project Invitation',
      message: `${req.user.name} added you to project "${project.name}"`,
      link: `/projects/${project._id}`,
      relatedProject: project._id,
    }, req.app.get('io'));

    const updated = await Project.findById(project._id)
      .populate('owner', 'name email avatar')
      .populate('members.user', 'name email avatar');

    res.json({ success: true, project: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route DELETE /api/projects/:id/members/:userId
exports.removeMember = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ success: false, message: 'Project not found.' });

    project.members = project.members.filter(
      m => m.user.toString() !== req.params.userId
    );
    await project.save();

    const updated = await Project.findById(project._id)
      .populate('owner', 'name email avatar')
      .populate('members.user', 'name email avatar');

    res.json({ success: true, project: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route POST /api/projects/:id/boards
exports.createBoard = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ success: false, message: 'Project not found.' });

    const board = await Board.create({
      ...req.body,
      project: req.params.id,
      position: project.boards.length,
    });

    project.boards.push(board._id);
    await project.save();

    const io = req.app.get('io');
    io.to(`project:${req.params.id}`).emit('board:created', board);

    res.status(201).json({ success: true, board });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route DELETE /api/projects/:projectId/boards/:boardId
exports.deleteBoard = async (req, res) => {
  try {
    const { projectId, boardId } = req.params;
    await Task.deleteMany({ board: boardId });
    await Board.findByIdAndDelete(boardId);

    await Project.findByIdAndUpdate(projectId, {
      $pull: { boards: boardId },
    });

    const io = req.app.get('io');
    io.to(`project:${projectId}`).emit('board:deleted', { boardId });

    res.json({ success: true, message: 'Board deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
