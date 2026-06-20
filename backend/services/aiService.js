/**
 * AI Service - ProjectFlow
 * Rule-based AI with OpenAI plug-in architecture.
 * Set OPENAI_API_KEY in .env to enable GPT-powered responses.
 */

const USE_OPENAI = !!process.env.OPENAI_API_KEY;

// ─── OpenAI Helper ────────────────────────────────────────────────────────────
async function callOpenAI(systemPrompt, userPrompt) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.7,
      max_tokens: 500,
    }),
  });
  const data = await response.json();
  return data.choices[0].message.content.trim();
}

// ─── Rule-Based Engine ────────────────────────────────────────────────────────
const HIGH_PRIORITY_KEYWORDS = [
  'urgent', 'critical', 'asap', 'emergency', 'blocker', 'hotfix',
  'production', 'outage', 'broken', 'crash', 'security', 'vulnerability',
  'deadline', 'client', 'demo', 'launch', 'release', 'bug', 'fix',
];
const LOW_PRIORITY_KEYWORDS = [
  'nice to have', 'someday', 'optional', 'minor', 'cleanup', 'refactor',
  'documentation', 'docs', 'readme', 'comment', 'style', 'cosmetic',
  'improve', 'enhance', 'future', 'later', 'low', 'wish',
];
const MEDIUM_PRIORITY_KEYWORDS = [
  'feature', 'update', 'add', 'implement', 'create', 'build', 'design',
  'integration', 'test', 'review', 'feedback', 'improve',
];

function ruleBasedPriority(title, description = '') {
  const text = `${title} ${description}`.toLowerCase();

  let highScore = 0, lowScore = 0;

  HIGH_PRIORITY_KEYWORDS.forEach(k => { if (text.includes(k)) highScore++; });
  LOW_PRIORITY_KEYWORDS.forEach(k => { if (text.includes(k)) lowScore++; });

  if (highScore >= 2) return { priority: 'urgent', reason: 'Contains multiple high-urgency indicators.' };
  if (highScore === 1) return { priority: 'high', reason: 'Contains urgency-related keywords.' };
  if (lowScore >= 1) return { priority: 'low', reason: 'Appears to be a non-critical improvement.' };
  return { priority: 'medium', reason: 'Standard task — no urgent or low-priority signals detected.' };
}

const DESCRIPTION_TEMPLATES = {
  bug: (title) => `## Bug Report\n\n**Issue:** ${title}\n\n**Steps to reproduce:**\n1. \n2. \n3. \n\n**Expected behavior:** \n\n**Actual behavior:** \n\n**Environment:** `,
  feature: (title) => `## Feature Request\n\n**Summary:** ${title}\n\n**Motivation:** Why is this feature needed?\n\n**Acceptance Criteria:**\n- [ ] \n- [ ] \n\n**Notes:** `,
  task: (title) => `## Task: ${title}\n\n**Objective:** Describe what needs to be done.\n\n**Approach:**\n1. \n2. \n\n**Definition of Done:**\n- [ ] `,
  test: (title) => `## Test: ${title}\n\n**Scope:** What needs to be tested?\n\n**Test Cases:**\n- [ ] Happy path\n- [ ] Edge cases\n- [ ] Error handling\n\n**Notes:** `,
  docs: (title) => `## Documentation: ${title}\n\n**Target Audience:** Who will read this?\n\n**Content Outline:**\n1. Introduction\n2. Usage\n3. Examples\n\n**Notes:** `,
};

function ruleBasedDescription(title) {
  const t = title.toLowerCase();
  let type = 'task';
  if (t.includes('bug') || t.includes('fix') || t.includes('error') || t.includes('crash')) type = 'bug';
  else if (t.includes('feature') || t.includes('add') || t.includes('implement') || t.includes('build')) type = 'feature';
  else if (t.includes('test') || t.includes('spec') || t.includes('e2e')) type = 'test';
  else if (t.includes('doc') || t.includes('readme') || t.includes('guide') || t.includes('wiki')) type = 'docs';
  return { description: DESCRIPTION_TEMPLATES[type](title), type };
}

const NEXT_STEPS_MAP = {
  todo: [
    'Break the task down into smaller subtasks',
    'Identify dependencies and blockers',
    'Assign the task to the right team member',
    'Set a realistic due date',
    'Add relevant labels or tags for filtering',
  ],
  in_progress: [
    'Write or update unit tests for changes',
    'Create a pull request / code review',
    'Update task description with progress notes',
    'Check for any blockers or dependencies',
    'Notify stakeholders of progress',
  ],
  done: [
    'Move related tasks to "In Progress"',
    'Update project documentation if needed',
    'Close any related issues or tickets',
    'Notify team members of completion',
    'Archive any temporary resources',
  ],
};

function ruleBasedNextSteps(title, description = '', status = 'todo') {
  const base = NEXT_STEPS_MAP[status] || NEXT_STEPS_MAP.todo;
  const t = `${title} ${description}`.toLowerCase();

  const extras = [];
  if (t.includes('api') || t.includes('endpoint')) extras.push('Test API endpoints with Postman or Insomnia');
  if (t.includes('ui') || t.includes('frontend') || t.includes('component')) extras.push('Test UI across different screen sizes');
  if (t.includes('database') || t.includes('migration') || t.includes('schema')) extras.push('Backup data before running migrations');
  if (t.includes('deploy') || t.includes('release')) extras.push('Verify staging environment before production');
  if (t.includes('review')) extras.push('Share feedback with the original author');

  return { steps: [...extras.slice(0, 2), ...base].slice(0, 5) };
}

function ruleBasedSummarize(taskTitle, comments) {
  const total = comments.length;
  const authors = [...new Set(comments.map(c => c.author?.name || 'Unknown'))];
  const latest = comments[comments.length - 1];
  const keywords = extractKeywords(comments.map(c => c.content).join(' '));

  const summary = [
    `This task has ${total} comment${total !== 1 ? 's' : ''} from ${authors.length} contributor${authors.length !== 1 ? 's' : ''} (${authors.slice(0, 3).join(', ')}${authors.length > 3 ? '…' : ''}).`,
    keywords.length ? `Key topics discussed: ${keywords.slice(0, 4).join(', ')}.` : '',
    latest ? `Most recent activity by ${latest.author?.name || 'Unknown'}: "${truncate(latest.content, 80)}"` : '',
  ].filter(Boolean).join(' ');

  return { summary };
}

function extractKeywords(text) {
  const stopWords = new Set(['the', 'a', 'an', 'is', 'it', 'in', 'on', 'at', 'to', 'for', 'of', 'and', 'or', 'but', 'we', 'i', 'this', 'that', 'with', 'as', 'be', 'by', 'was', 'are', 'have', 'has', 'not', 'can', 'will', 'should', 'need', 'also']);
  const freq = {};
  text.toLowerCase().replace(/[^a-z\s]/g, '').split(/\s+/).forEach(w => {
    if (w.length > 3 && !stopWords.has(w)) freq[w] = (freq[w] || 0) + 1;
  });
  return Object.entries(freq).sort((a, b) => b[1] - a[1]).map(([w]) => w);
}

function truncate(str, n) {
  return str.length > n ? str.slice(0, n - 1) + '…' : str;
}

// ─── Public API ───────────────────────────────────────────────────────────────
exports.suggestPriority = async (title, description = '') => {
  if (USE_OPENAI) {
    try {
      const raw = await callOpenAI(
        'You are a project management AI. Given a task title and description, respond ONLY with valid JSON: {"priority":"urgent|high|medium|low","reason":"one sentence explanation"}',
        `Title: ${title}\nDescription: ${description}`
      );
      return JSON.parse(raw);
    } catch (_) { /* fallback */ }
  }
  return ruleBasedPriority(title, description);
};

exports.generateDescription = async (title) => {
  if (USE_OPENAI) {
    try {
      const raw = await callOpenAI(
        'You are a project management AI. Generate a concise, professional task description in markdown. Respond ONLY with valid JSON: {"description":"markdown string","type":"bug|feature|task|test|docs"}',
        `Task title: ${title}`
      );
      return JSON.parse(raw);
    } catch (_) { /* fallback */ }
  }
  return ruleBasedDescription(title);
};

exports.summarizeComments = async (taskTitle, comments) => {
  if (USE_OPENAI) {
    try {
      const thread = comments.map(c => `${c.author?.name}: ${c.content}`).join('\n');
      const raw = await callOpenAI(
        'You are a project management AI. Summarize the comment thread for a task. Respond ONLY with valid JSON: {"summary":"2-3 sentence summary"}',
        `Task: ${taskTitle}\n\nComments:\n${thread}`
      );
      return JSON.parse(raw);
    } catch (_) { /* fallback */ }
  }
  return ruleBasedSummarize(taskTitle, comments);
};

exports.suggestNextSteps = async (title, description = '', status = 'todo') => {
  if (USE_OPENAI) {
    try {
      const raw = await callOpenAI(
        'You are a project management AI. Suggest 4-5 actionable next steps for this task. Respond ONLY with valid JSON: {"steps":["step1","step2","step3","step4","step5"]}',
        `Title: ${title}\nDescription: ${description}\nCurrent status: ${status}`
      );
      return JSON.parse(raw);
    } catch (_) { /* fallback */ }
  }
  return ruleBasedNextSteps(title, description, status);
};
