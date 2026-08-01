# Interview Platform - Project Files Documentation

## Backend Files (NestJS + Prisma)

### Core Bootstrap & Module Configuration

**`apps/backend/src/main.ts`**
- Bootstraps NestJS application on port 3001
- Enables CORS for frontend communication
- Entry point for all backend services

**`apps/backend/src/app.module.ts`**
- Root module importing all feature modules: Auth, Users, Interviews, Challenges, Execution, Admin, Collab
- Registers global guards: JwtAuthGuard (validates JWT tokens), RolesGuard (role-based access control)
- Configures Prisma database module

---

### Authentication & Authorization

**`apps/backend/src/auth/auth.service.ts`**
- Implements user registration with password hashing (bcrypt)
- Handles login flow: email/password validation → JWT token generation
- Supports CANDIDATE and INTERVIEWER roles; ADMIN role only via seed scripts
- Functions: `register()`, `login()`, password validation with bcrypt

**`apps/backend/src/auth/auth.controller.ts`**
- Routes: `POST /auth/register`, `POST /auth/login`, `GET /auth/me`
- Public routes for registration/login, protected routes for profile
- Uses JwtAuthGuard to verify tokens, returns user data on authenticated requests

**`apps/backend/src/auth/jwt-auth.guard.ts`**
- Global guard validating JWT from Authorization header
- Extracts token payload and attaches user info to request object
- Skips validation for routes marked with @Public() decorator

**`apps/backend/src/auth/jwt.strategy.ts`**
- Passport JWT strategy decoding and validating tokens
- Validates token signature and expiration
- Populates request.user with decoded payload (id, email, role)

**`apps/backend/src/auth/roles.guard.ts`**
- Route-level role validation using @Roles() decorator
- Blocks access if user role doesn't match required role(s)
- Works after JwtAuthGuard populates user data

**`apps/backend/src/auth/public.decorator.ts`**
- Custom decorator marking routes as publicly accessible
- Bypasses JWT and role validation for registration/login endpoints

---

### User Management

**`apps/backend/src/users/users.service.ts`**
- User profile retrieval and data management
- Functions for fetching user details by ID or email
- Used by other services for candidate/interviewer lookups

---

### Interview Room Management

**`apps/backend/src/interviews/interviews.service.ts`**
- Creates interview rooms with interviewer-candidate pairing
- Status tracking: SCHEDULED, ACTIVE, COMPLETED, CANCELLED
- Retrieves room details with participants' info
- Functions: `createRoom()`, `getRoom()`, `listInterviews()`, `updateStatus()`

**`apps/backend/src/interviews/interviews.controller.ts`**
- Routes: `POST /interviews` (create), `GET /interviews/:id` (fetch), `GET /interviews` (list all)
- Protected endpoints requiring INTERVIEWER or CANDIDATE role
- Returns room details including participant names and status

**`apps/backend/src/interviews/interviews.gateway.ts`**
- WebSocket (Socket.io) gateway for real-time collaboration
- Handles events: `joinRoom`, `leaveRoom`, `updateCode`, `broadcastExecution`
- Manages active rooms and user connections per room
- Stores collaborative code state so late joiners get current code
- Broadcasts code changes and execution results to all users in a room

---

### Coding Challenges

**`apps/backend/src/challenges/challenges.service.ts`**
- Creates coding challenges with title, description, difficulty
- Stores language-specific templates (starter code for each language)
- Stores driver code (test harness) for code execution
- Stores test cases (with expected outputs)
- Functions: `createChallenge()`, `getChallengeFullDetail()`, `listChallenges()`, `deleteChallenge()`

**`apps/backend/src/challenges/challenges.controller.ts`**
- Routes: `POST /challenges` (create), `GET /challenges/:id` (detail), `GET /challenges` (list)
- Interviewer-only endpoints for managing challenges
- Returns full challenge details (templates, drivers, test cases) for editing

---

### Code Execution Engine

**`apps/backend/src/execution/execution.service.ts`**
- Executes candidate code against test cases using Docker containers
- Supports: Python, JavaScript, C++, Java, TypeScript
- Each language has its own Docker image and compilation/run command
- Compares actual output with expected test case output
- Emits test results via WebSocket to real-time collaboration gateway
- Functions: `executeSubmission()` (runs code, compares outputs, returns pass/fail status)

**`apps/backend/src/execution/execution.controller.ts`**
- Routes: `POST /execution/submit` (test code solution), `POST /execution/run` (run + get output)
- Receives challenge ID, candidate code, language
- Triggers code execution and stores results in database

---

### Collaborative Code Sandbox

**`apps/backend/src/collab/collab.controller.ts`**
- Standalone lightweight code runner for collaborative editing (not test-based)
- Docker-based execution supporting multiple languages
- Higher resource restrictions: 128MB memory, 0.5 CPU
- 10-second timeout to prevent infinite loops
- Returns stdout/stderr output without test case validation
- Functions: `runCode()` (compiles and executes code in sandbox)

---

### Admin Dashboard

**`apps/backend/src/admin/admin.service.ts`**
- View/edit announcements (platform-wide messages)
- View all users with role, email, creation date
- Update user roles (CANDIDATE ↔ INTERVIEWER conversion)
- View all interviews with participant details and status
- View all coding challenges with solution statistics
- Functions: `getActiveAnnouncement()`, `upsertAnnouncement()`, `getAllUsers()`, `updateUserRole()`, `getAllInterviews()`, `getAllChallenges()`

**`apps/backend/src/admin/admin.controller.ts`**
- Protected routes requiring ADMIN role
- Endpoints for managing announcements, users, interviews, and challenges

**`apps/backend/src/admin/public-announcement.controller.ts`**
- Public endpoint: `GET /announcements/active`
- Returns current active announcement without authentication
- Used by frontend landing page and dashboard headers

---

## Frontend Files (Next.js + React)

### Root Layout & Navigation

**`apps/frontend/app/layout.tsx`**
- Root HTML and body setup
- Imports global CSS and fonts (Geist font family)
- Includes SessionSync component for cookie/localStorage sync
- Wraps all pages with session context

**`apps/frontend/app/page.tsx`** (Landing Page)
- Public landing page with navigation and CTA buttons
- Auto-redirects logged-in users based on role (INTERVIEWER → /interviewer, others → /dashboard)
- Checks localStorage for access_token and user_role
- Displays feature highlights and pricing (if applicable)

---

### Authentication Pages

**`apps/frontend/app/auth/login/page.tsx`**
- Login form with email and password fields
- Calls `POST /auth/login` endpoint
- Stores returned JWT and user role in localStorage + cookies via saveSession()
- Redirects to dashboard/interviewer page after successful login

**`apps/frontend/app/auth/register/page.tsx`**
- Registration form with email, password, name, and role selection
- Calls `POST /auth/register` endpoint
- Handles CANDIDATE or INTERVIEWER role selection
- Redirects to login after successful registration

---

### User Dashboards

**`apps/frontend/app/dashboard/layout.tsx`** & **`page.tsx`**
- Candidate dashboard showing assigned interviews
- Lists available challenges to attempt
- Shows interview history with status (scheduled, completed, etc.)
- Protected route: requires CANDIDATE or INTERVIEWER role

**`apps/frontend/app/interviewer/layout.tsx`** & **`page.tsx`**
- Interviewer dashboard for managing interviews and challenges
- Interface to create new interview rooms with candidates
- List and manage coding challenges (create, edit, delete)
- View scheduled and completed interviews
- Protected route: requires INTERVIEWER role only

**`apps/frontend/app/interviewer/interviews/page.tsx`**
- List all interviews created by this interviewer
- Filter by status (scheduled, active, completed)
- Quick-access link to join each interview

**`apps/frontend/app/interviewer/assessments/page.tsx`**
- List all coding challenges created by this interviewer
- CRUD operations for challenges
- Set difficulty, test cases, language templates

---

### Interview Room & Collaboration

**`apps/frontend/app/room/page.tsx`**
- Shared interview room accessed by both interviewer and candidate
- Real-time WebSocket connection for live updates
- Displays participant list (interviewer + candidate names)
- Shows interview status and timer

**`apps/frontend/app/collab/page.tsx`**
- Real-time collaborative code editor
- Handles WebSocket messages: `joinRoom`, `updateCode`, `broadcastExecution`
- Displays code from database + live updates from other users
- Shows execution output from sandbox runs
- Language selection for syntax highlighting

**`apps/frontend/app/assessment/page.tsx`**
- Challenge details and submission page
- Displays problem statement, constraints, examples
- Candidate submits code solution
- Shows test case results (pass/fail) after execution
- Compares actual output vs expected output

---

### Utility Components & Services

**`apps/frontend/components/SessionSync.tsx`**
- Client-side component syncing localStorage session to cookies
- Runs on app mount (useEffect hook)
- Sets access_token and user_role cookies with 7-day expiration
- Used by Next.js edge middleware for server-side route protection

**`apps/frontend/lib/api.ts`**
- Centralized API client configuration
- `authHeaders()`: Adds JWT from localStorage to all API requests
- `saveSession()`: Stores access_token, role, name, email in localStorage + cookies
- `clearSession()`: Removes all session data on logout
- `API_BASE`: Environment variable for backend URL (defaults to http://localhost:3001)

---

## Data Flow Summary

1. **Registration/Login** → User credentials → Auth service (bcrypt + JWT) → Token stored in localStorage/cookies
2. **Creating Interview** → Interviewer selects candidate → Interviews service creates room → Returns link
3. **Joining Interview** → User accesses room → WebSocket connection to gateway → Real-time sync starts
4. **Code Collaboration** → User edits code → Broadcast via WebSocket → All users see live updates
5. **Code Execution** → Submit code → Execution service spawns Docker container → Runs test cases → Results emitted via WebSocket
6. **Admin Actions** → Admin updates users/challenges/announcements → Stored in database → Reflected in all user dashboards

---

## Key Technologies by File Type

- **NestJS services** (.service.ts): Business logic, database operations with Prisma ORM
- **NestJS controllers** (.controller.ts): HTTP endpoints, request routing, response formatting
- **Guards** (.guard.ts): Authentication and authorization middleware
- **Gateways** (.gateway.ts): WebSocket event handling for real-time features
- **React/Next.js pages** (.tsx): UI components, client-side routing, form handling
- **Custom utilities** (SessionSync, api.ts): Session management and API client abstraction
