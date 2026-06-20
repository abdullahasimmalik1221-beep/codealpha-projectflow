const express = require('express');
const router = express.Router();
const { suggestPriority, generateDescription, summarizeComments, suggestNextSteps, analyzeTask } = require('../controllers/aiController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.post('/suggest-priority', suggestPriority);
router.post('/generate-description', generateDescription);
router.post('/summarize-comments/:taskId', summarizeComments);
router.post('/suggest-next-steps', suggestNextSteps);
router.post('/analyze-task/:taskId', analyzeTask);

module.exports = router;
