import React, { useState } from 'react';
import {
  Sparkles, Zap, FileText, MessageSquare, ArrowRight,
  CheckCircle2, Loader2, X, ChevronDown, ChevronUp,
} from 'lucide-react';
import { aiAPI } from '../../services/api';
import styles from './AiPanel.module.css';

const PRIORITY_META = {
  urgent: { color: '#ef4444', bg: '#fef2f2' },
  high:   { color: '#f97316', bg: '#fff7ed' },
  medium: { color: '#3b82f6', bg: '#eff6ff' },
  low:    { color: '#22c55e', bg: '#f0fdf4' },
};

export default function AiPanel({ task, onClose, onApply }) {
  const [loading, setLoading] = useState({});
  const [results, setResults] = useState({});
  const [expanded, setExpanded] = useState({ priority: true });

  const run = async (type) => {
    setLoading(p => ({ ...p, [type]: true }));
    setResults(p => ({ ...p, [type]: null }));
    try {
      let res;
      switch (type) {
        case 'priority':
          res = await aiAPI.suggestPriority({ title: task.title, description: task.description });
          setResults(p => ({ ...p, priority: res.data }));
          break;
        case 'description':
          res = await aiAPI.generateDescription({ title: task.title });
          setResults(p => ({ ...p, description: res.data }));
          break;
        case 'summary':
          res = await aiAPI.summarizeComments(task._id);
          setResults(p => ({ ...p, summary: res.data }));
          break;
        case 'nextSteps':
          res = await aiAPI.suggestNextSteps({ title: task.title, description: task.description, status: task.status });
          setResults(p => ({ ...p, nextSteps: res.data }));
          break;
        case 'analyze':
          res = await aiAPI.analyzeTask(task._id);
          setResults(p => ({
            ...p,
            priority: { priority: res.data.suggestions.priority, reason: res.data.suggestions.priorityReason },
            description: { description: res.data.suggestions.description },
            nextSteps: { steps: res.data.suggestions.nextSteps },
          }));
          setExpanded({ priority: true, description: true, nextSteps: true });
          break;
        default: break;
      }
    } catch (_) {}
    setLoading(p => ({ ...p, [type]: false }));
  };

  const toggle = (key) => setExpanded(p => ({ ...p, [key]: !p[key] }));

  return (
    <div className={styles.panel}>
      <div className={styles.panelHeader}>
        <div className={styles.panelTitle}>
          <Sparkles size={18} />
          <span>AI Assistant</span>
        </div>
        <div className={styles.headerActions}>
          <button
            className={styles.analyzeAllBtn}
            onClick={() => run('analyze')}
            disabled={loading.analyze}
          >
            {loading.analyze
              ? <Loader2 size={14} className={styles.spin} />
              : <Zap size={14} />
            }
            Analyze All
          </button>
          <button className={styles.closeBtn} onClick={onClose}><X size={16} /></button>
        </div>
      </div>

      <div className={styles.panelBody}>
        {/* Priority Suggestion */}
        <AiCard
          icon={<Flag size={15} />}
          title="Priority Suggestion"
          expanded={expanded.priority}
          onToggle={() => toggle('priority')}
          onRun={() => run('priority')}
          loading={loading.priority}
          runLabel="Suggest Priority"
        >
          {results.priority && (
            <div className={styles.priorityResult}>
              <div
                className={styles.priorityBadge}
                style={{
                  color: PRIORITY_META[results.priority.priority]?.color,
                  background: PRIORITY_META[results.priority.priority]?.bg,
                }}
              >
                {results.priority.priority?.toUpperCase()}
              </div>
              <p className={styles.reason}>{results.priority.reason}</p>
              <button
                className={styles.applyBtn}
                onClick={() => { onApply('priority', results.priority.priority); }}
              >
                <CheckCircle2 size={14} /> Apply Priority
              </button>
            </div>
          )}
        </AiCard>

        {/* Generate Description */}
        <AiCard
          icon={<FileText size={15} />}
          title="Generate Description"
          expanded={expanded.description}
          onToggle={() => toggle('description')}
          onRun={() => run('description')}
          loading={loading.description}
          runLabel="Generate"
        >
          {results.description && (
            <div className={styles.descResult}>
              <pre className={styles.generatedDesc}>{results.description.description}</pre>
              <button
                className={styles.applyBtn}
                onClick={() => onApply('description', results.description.description)}
              >
                <CheckCircle2 size={14} /> Apply Description
              </button>
            </div>
          )}
        </AiCard>

        {/* Summarize Comments */}
        <AiCard
          icon={<MessageSquare size={15} />}
          title="Summarize Comments"
          expanded={expanded.summary}
          onToggle={() => toggle('summary')}
          onRun={() => run('summary')}
          loading={loading.summary}
          runLabel="Summarize"
        >
          {results.summary && (
            <div className={styles.summaryResult}>
              <p>{results.summary.summary}</p>
            </div>
          )}
        </AiCard>

        {/* Next Steps */}
        <AiCard
          icon={<ArrowRight size={15} />}
          title="Suggest Next Steps"
          expanded={expanded.nextSteps}
          onToggle={() => toggle('nextSteps')}
          onRun={() => run('nextSteps')}
          loading={loading.nextSteps}
          runLabel="Suggest Steps"
        >
          {results.nextSteps && (
            <div className={styles.stepsResult}>
              <ol className={styles.stepList}>
                {results.nextSteps.steps?.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            </div>
          )}
        </AiCard>
      </div>

      <div className={styles.panelFooter}>
        <span>Powered by AI · Results may vary</span>
      </div>
    </div>
  );
}

function Flag({ size }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/>
      <line x1="4" y1="22" x2="4" y2="15"/>
    </svg>
  );
}

function AiCard({ icon, title, expanded, onToggle, onRun, loading, runLabel, children }) {
  return (
    <div className={styles.card}>
      <div className={styles.cardHeader} onClick={onToggle}>
        <div className={styles.cardTitle}>
          {icon}
          <span>{title}</span>
        </div>
        <div className={styles.cardActions}>
          {!loading && (
            <button
              className={styles.runBtn}
              onClick={(e) => { e.stopPropagation(); onRun(); }}
            >
              {runLabel}
            </button>
          )}
          {loading && <Loader2 size={14} className={styles.spin} />}
          {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </div>
      </div>
      {expanded && (
        <div className={styles.cardBody}>
          {children || (
            <p className={styles.emptyHint}>Click "{runLabel}" to get AI suggestions.</p>
          )}
        </div>
      )}
    </div>
  );
}
