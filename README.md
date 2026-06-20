# 🚀 ProjectFlow — Full-Stack Project Management Tool

A production-grade collaborative project management system built for teams. Think Trello + Asana, with real-time collaboration and an AI-powered task assistant.

---


## ✨ Feature Overview

| Category | Features |
|---|---|
| **Auth** | Register, Login, JWT, Profile management |
| **Projects** | Create, update, delete, color-coded, member roles |
| **Boards** | Drag-and-drop Kanban columns, custom boards |
| **Tasks** | CRUD, priorities, due dates, labels, assignees |
| **Comments** | Real-time comments, edit, delete, typing indicators |
| **Notifications** | Live push for assignments, comments, status changes |
| **AI Assistant** | Priority suggestion, description generation, comment summarization, next-step suggestions |
| **Real-time** | Socket.io for task moves, comments, board changes |

---
---

## 📸 Screenshots
---

### 📊 Dashboard
![Dashboard](screenshots/dashboard.png)

---

### 📌 Project Board (Kanban)
![Board View](screenshots/board.png)

---

### 📝 Task Detail + AI Assistant
![Task Detail](screenshots/task-detail.png)
![AI Panel](screenshots/ai-panel.png)

---

---

### 👤 Profile Page
![Profile](screenshots/profile.png)

## 🛠 Tech Stack

**Backend**
- Node.js + Express.js
- MongoDB + Mongoose
- JWT Authentication (bcryptjs)
- Socket.io (real-time)
- Rule-based AI engine (OpenAI-ready plug-in)

**Frontend**
- React 18 (Create React App)
- CSS Modules (no Tailwind dependency — pure custom design system)
- @hello-pangea/dnd (drag and drop)
- Socket.io-client
- Axios
- date-fns
- lucide-react

---

## 📁 Project Structure

```
projectflow/
├── backend/
│   ├── models/          # Mongoose schemas: User, Project, Board, Task, Comment, Notification
│   ├── routes/          # Express routers: auth, projects, tasks, comments, notifications, ai
│   ├── controllers/     # Business logic per entity
│   ├── middleware/       # JWT auth guard, error handler
│   ├── services/        # aiService, notificationService, socketService
│   ├── .env.example
│   └── server.js        # Entry point — Express + Socket.io
│
├── frontend/
│   └── src/
│       ├── context/     # AuthContext, NotificationContext
│       ├── services/    # api.js (Axios), socket.js
│       ├── pages/       # LoginPage, RegisterPage, DashboardPage,
│       │                #  ProjectBoardPage, TaskDetailPage,
│       │                #  NotificationsPage, ProfilePage
│       └── components/
│           ├── layout/  # AppLayout (sidebar + topbar)
│           ├── board/   # MemberManager
│           ├── ai/      # AiPanel
│           └── ui/      # Modal
│
└── README.md
```

---

## 🗄 Database Schema

```
User       { name, email, password(hashed), avatar, role, isOnline }
Project    { name, description, color, owner→User, members[{user,role}], boards[], status }
Board      { name, project→Project, color, position, tasks[] }
Task       { title, description, project, board, status, priority, assignees[], createdBy,
             dueDate, labels[], position, aiSuggestions{}, comments[] }
Comment    { content, task→Task, author→User, isEdited }
Notification { recipient, sender, type, title, message, link, isRead, relatedTask, relatedProject }
```

**Task Status:** `todo | in_progress | done`
**Task Priority:** `low | medium | high | urgent`
**Member Roles:** `admin | member | viewer`

---

## ⚡ Quick Start

### Prerequisites
- Node.js 18+
- MongoDB (local or [MongoDB Atlas](https://www.mongodb.com/atlas))

### 1. Clone & Install

```bash
git clone <repo-url>
cd projectflow

# Install all dependencies at once
npm run install:all
```

### 2. Configure Environment

```bash
# Backend
cp backend/.env.example backend/.env
```

Edit `backend/.env`:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/projectflow
JWT_SECRET=change_this_to_a_secure_random_string
JWT_EXPIRE=7d
CLIENT_URL=http://localhost:3000

# Optional: enables GPT-powered AI instead of rule-based
OPENAI_API_KEY=sk-...
```

```bash
# Frontend
cp frontend/.env.example frontend/.env
```

Edit `frontend/.env`:
```env
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_SOCKET_URL=http://localhost:5000
```

### 3. Run (Development)

```bash
# Both backend + frontend concurrently
npm run dev

# Or separately:
npm run dev:backend    # http://localhost:5000
npm run dev:frontend   # http://localhost:3000
```

### 4. Open the app

Visit [http://localhost:3000](http://localhost:3000) and register a new account.

---

## 🤖 AI Feature Details

The AI assistant lives inside every task detail page. Click **AI Assistant** to open the panel.

### How it works

| Feature | Endpoint | Description |
|---|---|---|
| Priority Suggestion | `POST /api/ai/suggest-priority` | Analyzes title + description keywords |
| Generate Description | `POST /api/ai/generate-description` | Templates based on task type (bug/feature/task/test/docs) |
| Summarize Comments | `POST /api/ai/summarize-comments/:taskId` | Digest of the comment thread |
| Next Steps | `POST /api/ai/suggest-next-steps` | Actionable suggestions based on status |
| Analyze All | `POST /api/ai/analyze-task/:taskId` | Runs all 3 analyses in one call |

### Rule-Based Engine (default)
Works 100% offline — no API key needed. Uses keyword scoring and pattern matching.

### OpenAI Mode (optional)
Set `OPENAI_API_KEY` in `backend/.env` and the service auto-upgrades to GPT-3.5-turbo with graceful fallback.

---

## 🔌 Socket.io Events

| Event | Direction | Payload |
|---|---|---|
| `join:project` | client→server | `projectId` |
| `join:task` | client→server | `taskId` |
| `task:created` | server→client | `{ task, boardId }` |
| `task:updated` | server→client | `task` |
| `task:deleted` | server→client | `{ taskId, boardId }` |
| `task:moved` | server→client | `{ task, fromBoardId, toBoardId }` |
| `board:created` | server→client | `board` |
| `board:deleted` | server→client | `{ boardId }` |
| `comment:new` | server→client | `comment` |
| `comment:updated` | server→client | `comment` |
| `comment:deleted` | server→client | `{ commentId }` |
| `notification:new` | server→client | `notification` |
| `user:typing` | server→client | `{ userId, name, taskId }` |
| `user:online` | server→client | `{ userId, isOnline }` |

---

## 📡 REST API Reference

### Auth
```
POST   /api/auth/register
POST   /api/auth/login
GET    /api/auth/me                  🔒
PUT    /api/auth/profile             🔒
GET    /api/auth/users/search?q=     🔒
```

### Projects
```
GET    /api/projects                 🔒
POST   /api/projects                 🔒
GET    /api/projects/:id             🔒
PUT    /api/projects/:id             🔒
DELETE /api/projects/:id             🔒
POST   /api/projects/:id/members     🔒
DELETE /api/projects/:id/members/:uid 🔒
POST   /api/projects/:id/boards      🔒
DELETE /api/projects/:id/boards/:bid 🔒
```

### Tasks
```
GET    /api/tasks/:id                🔒
POST   /api/tasks                    🔒
PUT    /api/tasks/:id                🔒
DELETE /api/tasks/:id                🔒
POST   /api/tasks/:id/assign         🔒
PUT    /api/tasks/:id/move           🔒
```

### Comments
```
POST   /api/comments                 🔒
PUT    /api/comments/:id             🔒
DELETE /api/comments/:id             🔒
```

### Notifications
```
GET    /api/notifications            🔒
PUT    /api/notifications/read-all   🔒
PUT    /api/notifications/:id/read   🔒
DELETE /api/notifications/:id        🔒
```

### AI
```
POST   /api/ai/suggest-priority      🔒
POST   /api/ai/generate-description  🔒
POST   /api/ai/summarize-comments/:taskId 🔒
POST   /api/ai/suggest-next-steps    🔒
POST   /api/ai/analyze-task/:taskId  🔒
```

🔒 = Requires `Authorization: Bearer <token>`

---

## 🚀 Deployment

### Backend (Railway / Render / Fly.io)

1. Push the `backend/` folder to your service
2. Set environment variables (same as `.env`)
3. Set start command: `node server.js`
4. Point `MONGODB_URI` to MongoDB Atlas

### Frontend (Vercel / Netlify)

1. Push the `frontend/` folder
2. Set build command: `npm run build`
3. Set output directory: `build`
4. Add env vars:
   ```
   REACT_APP_API_URL=https://your-backend.railway.app/api
   REACT_APP_SOCKET_URL=https://your-backend.railway.app
   ```

### Docker (optional)
```dockerfile
# backend/Dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 5000
CMD ["node", "server.js"]
```

---

## 🔐 Security Notes

- Passwords hashed with bcrypt (12 rounds)
- JWT stored in localStorage (upgrade to httpOnly cookies for production)
- All protected routes require valid JWT
- Input validation via `express-validator`
- CORS restricted to `CLIENT_URL`

---

## 🧩 Extending the Project

| What to add | Where |
|---|---|
| File attachments | Add multer middleware + S3 upload in task routes |
| Email notifications | Add nodemailer service in `notificationService.js` |
| Task checklists | Add `checklist[]` field to Task model |
| Time tracking | Add `timeEntries[]` to Task model |
| OAuth login | Add passport.js strategies to auth routes |
| Dark mode | Add CSS vars toggle in `index.css` |
| Mobile app | Reuse API + Socket with React Native |

---

## 📸 Pages

| Route | Page |
|---|---|
| `/login` | Login |
| `/register` | Register |
| `/dashboard` | All projects + stats |
| `/projects/:id` | Kanban board |
| `/projects/:id/tasks/:id` | Task detail + AI |
| `/notifications` | Notification center |
| `/profile` | User profile |

---

Built with ❤️ for the internship program. Production-quality, extensible, real-world architecture.
