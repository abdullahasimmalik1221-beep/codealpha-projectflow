const Task = require('../models/Task');
const Comment = require('../models/Comment');
const aiService = require('../services/aiService');

// @route POST /api/ai/suggest-priority
exports.suggestPriority = async (req, res) => {
  try {
    const { title, description } = req.body;
    if (!title) return res.status(400).json({ success: false, message: 'Title required.' });

    const result = await aiService.suggestPriority(title, description);
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route POST /api/ai/generate-description
exports.generateDescription = async (req, res) => {
  try {
    const { title } = req.body;
    if (!title) return res.status(400).json({ success: false, message: 'Title required.' });

    const result = await aiService.generateDescription(title);
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route POST /api/ai/summarize-comments/:taskId
exports.summarizeComments = async (req, res) => {
  try {
    const task = await Task.findById(req.params.taskId);
    if (!task) return res.status(404).json({ success: false, message: 'Task not found.' });

    const comments = await Comment.find({ task: req.params.taskId })
      .populate('author', 'name')
      .sort('createdAt');

    if (comments.length === 0) {
      return res.json({ success: true, summary: 'No comments yet.' });
    }

    const result = await aiService.summarizeComments(task.title, comments);
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route POST /api/ai/suggest-next-steps
exports.suggestNextSteps = async (req, res) => {
  try {
    const { title, description, status } = req.body;
    if (!title) return res.status(400).json({ success: false, message: 'Title required.' });

    const result = await aiService.suggestNextSteps(title, description, status);
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route POST /api/ai/analyze-task/:taskId
exports.analyzeTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.taskId)
      .populate('assignees', 'name')
      .populate('createdBy', 'name');

    if (!task) return res.status(404).json({ success: false, message: 'Task not found.' });

    const [priority, description, nextSteps] = await Promise.all([
      aiService.suggestPriority(task.title, task.description),
      task.description ? Promise.resolve({ description: task.description }) : aiService.generateDescription(task.title),
      aiService.suggestNextSteps(task.title, task.description, task.status),
    ]);

    const suggestions = {
      priority: priority.priority,
      priorityReason: priority.reason,
      description: description.description,
      nextSteps: nextSteps.steps,
      generatedAt: new Date(),
    };

    task.aiSuggestions = suggestions;
    await task.save();

    res.json({ success: true, suggestions });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
