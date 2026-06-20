import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import {
  Plus, Settings, Users, Trash2, MoreHorizontal,
  User, Calendar, Tag, ChevronDown, X,
} from 'lucide-react';
import { projectAPI, taskAPI } from '../services/api';
import { getSocket, joinProject, leaveProject } from '../services/socket';
import { useAuth } from '../context/AuthContext';
import { formatDistanceToNow } from 'date-fns';
import Modal from '../components/ui/Modal';
import MemberManager from '../components/board/MemberManager';
import styles from './ProjectBoardPage.module.css';

const PRIORITY_META = {
  urgent: { label: 'Urgent', color: '#ef4444', bg: '#fef2f2' },
  high:   { label: 'High',   color: '#f97316', bg: '#fff7ed' },
  medium: { label: 'Medium', color: '#3b82f6', bg: '#eff6ff' },
  low:    { label: 'Low',    color: '#22c55e', bg: '#f0fdf4' },
};

export default function ProjectBoardPage() {
  const { projectId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [boards, setBoards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddBoard, setShowAddBoard] = useState(false);
  const [newBoardName, setNewBoardName] = useState('');
  const [showMembers, setShowMembers] = useState(false);
  const [addingTaskTo, setAddingTaskTo] = useState(null);
  const [newTaskTitle, setNewTaskTitle] = useState('');

  const fetchProject = useCallback(async () => {
    setLoading(true);
    try {
      const res = await projectAPI.getOne(projectId);
      setProject(res.data.project);
      setBoards(res.data.project.boards || []);
    } catch (_) {}
    setLoading(false);
  }, [projectId]);

  useEffect(() => {
    fetchProject();
    joinProject(projectId);

    const socket = getSocket();
    if (socket) {
      socket.on('task:created', ({ task, boardId }) => {
        setBoards(prev => prev.map(b =>
          b._id === boardId ? { ...b, tasks: [...(b.tasks || []), task] } : b
        ));
      });
      socket.on('task:updated', (updatedTask) => {
        setBoards(prev => prev.map(b => ({
          ...b,
          tasks: (b.tasks || []).map(t => t._id === updatedTask._id ? updatedTask : t),
        })));
      });
      socket.on('task:deleted', ({ taskId, boardId }) => {
        setBoards(prev => prev.map(b =>
          b._id === boardId ? { ...b, tasks: (b.tasks || []).filter(t => t._id !== taskId) } : b
        ));
      });
      socket.on('task:moved', ({ task, fromBoardId, toBoardId }) => {
        setBoards(prev => prev.map(b => {
          if (b._id === fromBoardId) return { ...b, tasks: (b.tasks || []).filter(t => t._id !== task._id) };
          if (b._id === toBoardId) return { ...b, tasks: [...(b.tasks || []), task] };
          return b;
        }));
      });
      socket.on('board:created', (board) => {
        setBoards(prev => [...prev, { ...board, tasks: [] }]);
      });
      socket.on('board:deleted', ({ boardId }) => {
        setBoards(prev => prev.filter(b => b._id !== boardId));
      });
    }
    return () => {
      leaveProject(projectId);
      if (socket) {
        socket.off('task:created');
        socket.off('task:updated');
        socket.off('task:deleted');
        socket.off('task:moved');
        socket.off('board:created');
        socket.off('board:deleted');
      }
    };
  }, [projectId, fetchProject]);

  const onDragEnd = async (result) => {
    const { source, destination, draggableId } = result;
    if (!destination) return;
    if (source.droppableId === destination.droppableId && source.index === destination.index) return;

    const fromBoard = source.droppableId;
    const toBoard = destination.droppableId;

    // Optimistic update
    setBoards(prev => {
      const next = prev.map(b => ({ ...b, tasks: [...(b.tasks || [])] }));
      const srcBoard = next.find(b => b._id === fromBoard);
      const dstBoard = next.find(b => b._id === toBoard);
      if (!srcBoard || !dstBoard) return prev;
      const [task] = srcBoard.tasks.splice(source.index, 1);
      dstBoard.tasks.splice(destination.index, 0, task);
      return next;
    });

    try {
      await taskAPI.move(draggableId, {
        fromBoardId: fromBoard,
        toBoardId: toBoard,
        position: destination.index,
      });
    } catch (_) { fetchProject(); }
  };

  const handleAddBoard = async (e) => {
    e.preventDefault();
    if (!newBoardName.trim()) return;
    try {
      await projectAPI.createBoard(projectId, { name: newBoardName });
      setNewBoardName('');
      setShowAddBoard(false);
    } catch (_) {}
  };

  const handleDeleteBoard = async (boardId) => {
    if (!window.confirm('Delete this board and all its tasks?')) return;
    try {
      await projectAPI.deleteBoard(projectId, boardId);
    } catch (_) {}
  };

  const handleQuickAddTask = async (e, boardId) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    try {
      await taskAPI.create({ title: newTaskTitle, boardId, projectId });
      setNewTaskTitle('');
      setAddingTaskTo(null);
    } catch (_) {}
  };

  if (loading) return <BoardSkeleton />;
  if (!project) return <div className={styles.error}>Project not found.</div>;

  return (
    <div className={styles.page}>
      {/* Header */}
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <div className={styles.projectColor} style={{ background: project.color }} />
          <div>
            <h1 className={styles.projectName}>{project.name}</h1>
            {project.description && <p className={styles.projectDesc}>{project.description}</p>}
          </div>
        </div>
        <div className={styles.headerActions}>
          <div className={styles.memberAvatars}>
            {project.members?.slice(0, 5).map((m, i) => (
              <div key={m.user?._id || i} className={styles.memberAvatar} title={m.user?.name} style={{ zIndex: 5 - i, marginLeft: i > 0 ? -8 : 0 }}>
                {m.user?.name?.charAt(0)}
              </div>
            ))}
          </div>
          <button className={styles.membersBtn} onClick={() => setShowMembers(true)}>
            <Users size={16} /> Members
          </button>
        </div>
      </div>

      {/* Board */}
      <div className={styles.boardContainer}>
        <DragDropContext onDragEnd={onDragEnd}>
          <div className={styles.boardColumns}>
            {boards.map(board => (
              <BoardColumn
                key={board._id}
                board={board}
                projectId={projectId}
                onDeleteBoard={handleDeleteBoard}
                onAddTask={() => setAddingTaskTo(board._id)}
                addingTask={addingTaskTo === board._id}
                newTaskTitle={newTaskTitle}
                setNewTaskTitle={setNewTaskTitle}
                onQuickAdd={(e) => handleQuickAddTask(e, board._id)}
                onCancelAdd={() => { setAddingTaskTo(null); setNewTaskTitle(''); }}
                navigate={navigate}
              />
            ))}

            {/* Add Board */}
            <div className={styles.addBoardCol}>
              {showAddBoard ? (
                <form onSubmit={handleAddBoard} className={styles.addBoardForm}>
                  <input
                    autoFocus type="text" placeholder="Board name"
                    value={newBoardName}
                    onChange={e => setNewBoardName(e.target.value)}
                  />
                  <div className={styles.addBoardActions}>
                    <button type="submit">Add</button>
                    <button type="button" onClick={() => setShowAddBoard(false)}><X size={14} /></button>
                  </div>
                </form>
              ) : (
                <button className={styles.addBoardBtn} onClick={() => setShowAddBoard(true)}>
                  <Plus size={16} /> Add Board
                </button>
              )}
            </div>
          </div>
        </DragDropContext>
      </div>

      {/* Members Modal */}
      <Modal isOpen={showMembers} onClose={() => setShowMembers(false)} title="Project Members" size="md">
        <MemberManager project={project} onUpdate={fetchProject} currentUser={user} />
      </Modal>
    </div>
  );
}

// ── BoardColumn ───────────────────────────────────────────────────────────────
function BoardColumn({ board, projectId, onDeleteBoard, onAddTask, addingTask, newTaskTitle, setNewTaskTitle, onQuickAdd, onCancelAdd, navigate }) {
  const [showMenu, setShowMenu] = useState(false);
  const tasks = board.tasks || [];

  return (
    <div className={styles.column}>
      <div className={styles.columnHeader}>
        <div className={styles.columnTitle}>
          <span className={styles.columnDot} style={{ background: board.color || '#94a3b8' }} />
          <span className={styles.columnName}>{board.name}</span>
          <span className={styles.taskCount}>{tasks.length}</span>
        </div>
        <div className={styles.columnActions}>
          <button className={styles.colMenuBtn} onClick={() => setShowMenu(v => !v)}>
            <MoreHorizontal size={16} />
          </button>
          {showMenu && (
            <div className={styles.colDropdown}>
              <button onClick={() => { onDeleteBoard(board._id); setShowMenu(false); }}>
                <Trash2 size={13} /> Delete Board
              </button>
            </div>
          )}
          <button className={styles.colAddBtn} onClick={onAddTask}>
            <Plus size={16} />
          </button>
        </div>
      </div>

      <Droppable droppableId={board._id}>
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className={`${styles.taskList} ${snapshot.isDraggingOver ? styles.dragOver : ''}`}
          >
            {tasks.map((task, index) => (
              <Draggable key={task._id} draggableId={task._id} index={index}>
                {(prov, snap) => (
                  <div
                    ref={prov.innerRef}
                    {...prov.draggableProps}
                    {...prov.dragHandleProps}
                    className={`${styles.taskCard} ${snap.isDragging ? styles.dragging : ''}`}
                    onClick={() => navigate(`/projects/${projectId}/tasks/${task._id}`)}
                  >
                    <TaskCard task={task} />
                  </div>
                )}
              </Draggable>
            ))}
            {provided.placeholder}

            {addingTask && (
              <form onSubmit={onQuickAdd} className={styles.quickAddForm}>
                <textarea
                  autoFocus rows={2} placeholder="Task title..."
                  value={newTaskTitle}
                  onChange={e => setNewTaskTitle(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); onQuickAdd(e); } }}
                />
                <div className={styles.quickAddActions}>
                  <button type="submit">Add Task</button>
                  <button type="button" onClick={onCancelAdd}><X size={14} /></button>
                </div>
              </form>
            )}
          </div>
        )}
      </Droppable>
    </div>
  );
}

// ── TaskCard ──────────────────────────────────────────────────────────────────
function TaskCard({ task }) {
  const pm = PRIORITY_META[task.priority] || PRIORITY_META.medium;
  return (
    <div className={styles.taskInner}>
      {task.labels?.length > 0 && (
        <div className={styles.labels}>
          {task.labels.slice(0, 3).map(l => (
            <span key={l} className={styles.label}>{l}</span>
          ))}
        </div>
      )}
      <p className={styles.taskTitle}>{task.title}</p>
      <div className={styles.taskMeta}>
        <span className={styles.priorityBadge} style={{ color: pm.color, background: pm.bg }}>
          {pm.label}
        </span>
        <div className={styles.taskFooter}>
          {task.dueDate && (
            <span className={styles.dueDate}>
              <Calendar size={11} />
              {new Date(task.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            </span>
          )}
          {task.comments?.length > 0 && (
            <span className={styles.commentCount}>💬 {task.comments.length}</span>
          )}
          {task.assignees?.length > 0 && (
            <div className={styles.assigneeAvatars}>
              {task.assignees.slice(0, 3).map((a, i) => (
                <div key={a._id} className={styles.assigneeAvatar} title={a.name}
                  style={{ marginLeft: i > 0 ? -6 : 0 }}>
                  {a.name?.charAt(0)}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function BoardSkeleton() {
  return (
    <div className={styles.page}>
      <div className={styles.header} style={{ gap: 12 }}>
        <div className="skeleton" style={{ width: 200, height: 28, borderRadius: 6 }} />
      </div>
      <div className={styles.boardContainer}>
        <div style={{ display: 'flex', gap: 20, padding: '0 32px' }}>
          {[1,2,3].map(i => (
            <div key={i} className="skeleton" style={{ width: 280, height: 400, borderRadius: 12, flexShrink: 0 }} />
          ))}
        </div>
      </div>
    </div>
  );
}
