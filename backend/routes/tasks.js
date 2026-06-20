// routes/tasks.js
const express = require('express');
const router = express.Router();
const { getTask, createTask, updateTask, deleteTask, assignTask, moveTask } = require('../controllers/taskController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.route('/').post(createTask);
router.route('/:id').get(getTask).put(updateTask).delete(deleteTask);
router.route('/:id/assign').post(assignTask);
router.route('/:id/move').put(moveTask);

module.exports = router;
