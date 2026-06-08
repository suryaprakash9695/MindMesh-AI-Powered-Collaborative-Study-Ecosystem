# Design Document: MindMesh AI Study Platform

## Overview

MindMesh is a full-stack AI-powered collaborative study ecosystem built using the MERN stack (MySQL variant) with real-time communication capabilities. The platform leverages the Groq API (llama-3.3-70b-versatile model) to provide intelligent content processing, quiz generation, doubt solving, and study planning features.

### Core Architecture

The system follows a three-tier architecture:

1. **Presentation Layer**: React-based SPA with responsive UI, theme support, and real-time updates
2. **Application Layer**: Node.js/Express REST API with WebSocket support for real-time features
3. **Data Layer**: MySQL relational database with normalized schema for data integrity

### Key Design Principles

- **Separation of Concerns**: Clear boundaries between authentication, AI services, file processing, and real-time communication
- **Stateless API**: JWT-based authentication enables horizontal scaling
- **Asynchronous Processing**: AI operations handled asynchronously to prevent blocking
- **Real-time Communication**: WebSocket connections for study room collaboration
- **Security First**: Input validation, SQL injection prevention, secure file uploads, and rate limiting

## Architecture

### System Components

```mermaid
graph TB
    Client[React Client]
    API[Express API Server]
    WS[WebSocket Server]
    Auth[Authentication Service]
    AI[Groq AI Service]
    PDF[PDF Parser]
    DB[(MySQL Database)]
    Storage[File Storage]
    
    Client -->|HTTP/HTTPS| API
    Client -->|WebSocket| WS
    API --> Auth
    API --> AI
    API --> PDF
    API --> DB
    API --> Storage
    WS --> DB
    Auth --> DB
```

### Technology Stack

**Frontend:**
- React 18+ with functional components and hooks
- React Router for navigation
- Axios for HTTP requests
- Socket.io-client for WebSocket communication
- Chart.js or Recharts for analytics visualization
- Framer Motion for animations
- Tailwind CSS with glassmorphism effects

**Backend:**
- Node.js with Express.js framework
- Socket.io for WebSocket server
- JWT for authentication
- Bcrypt for password hashing
- Multer for file upload handling
- pdf-parse for PDF text extraction
- Axios for Groq API communication
- express-validator for input validation
- Helmet for security headers
- express-rate-limit for API rate limiting

**Database:**
- MySQL 8.0+ with InnoDB engine
- Connection pooling via mysql2
- Indexed columns for query optimization

**External Services:**
- Groq API (llama-3.3-70b-versatile) for AI features

### Request Flow Patterns

**Standard API Request:**
```
Client → API Endpoint → Auth Middleware → Validation Middleware → Controller → Service Layer → Database → Response
```

**AI-Enhanced Request:**
```
Client → API Endpoint → Auth Middleware → Controller → Groq Service → AI Processing → Database Storage → Response
```

**Real-time Communication:**
```
Client → WebSocket Connection → Socket.io Server → Event Handler → Database → Broadcast to Room Participants
```

## Components and Interfaces

### Authentication Service

**Responsibilities:**
- User registration with password hashing
- Login with JWT token generation
- Token validation for protected routes
- Session management

**Interface:**
```javascript
class AuthenticationService {
  async register(name, email, password): Promise<{token, user}>
  async login(email, password): Promise<{token, user}>
  async validateToken(token): Promise<{userId, email}>
  async updateProfile(userId, updates): Promise<void>
}
```

**Security Measures:**
- Bcrypt with salt rounds of 10 for password hashing
- JWT tokens with 7-day expiration
- Password minimum length validation (8 characters)
- Email uniqueness enforcement

### AI Service (Groq Integration)

**Responsibilities:**
- Content summarization
- Key point extraction
- Definition extraction
- Question generation
- Quiz generation (MCQ, True/False, Long-form, Viva)
- Flashcard generation
- Doubt solving (Simple, Detailed, Exam modes)
- Study plan generation
- PYQ analysis
- Revision material generation

**Interface:**
```javascript
class GroqService {
  async generateSummary(text): Promise<string>
  async extractKeyPoints(text): Promise<string>
  async extractDefinitions(text): Promise<string>
  async generateQuestions(text): Promise<string>
  async generateQuiz(text, difficulty, count, type): Promise<string>
  async generateFlashcards(text, count): Promise<string>
  async solveDoubt(question, mode): Promise<string>
  async generateStudyPlan(subjects, examDate, weakSubjects): Promise<string>
  async analyzePYQ(questions): Promise<string>
  async generateRevisionMaterial(text, type): Promise<string>
}
```

**Configuration:**
- Model: llama-3.3-70b-versatile
- Max tokens: 1000-2000 (varies by operation)
- Temperature: 0.7
- Timeout: 30 seconds
- Text truncation: 8000 characters for input

### PDF Parser Service

**Responsibilities:**
- Extract text content from uploaded PDF files
- Handle parsing errors gracefully
- Support multi-page documents

**Interface:**
```javascript
class PDFParser {
  async extractText(filePath): Promise<string>
  async validatePDF(filePath): Promise<boolean>
}
```

**Constraints:**
- Maximum file size: 10MB
- Supported formats: PDF only
- Text extraction using pdf-parse library

### File Upload Service

**Responsibilities:**
- Handle multipart file uploads
- Validate file types and sizes
- Store files securely
- Generate unique filenames

**Interface:**
```javascript
class FileUploadService {
  async uploadFile(file, userId): Promise<{filePath, fileName, fileSize}>
  async validateFile(file): Promise<boolean>
  async deleteFile(filePath): Promise<void>
}
```

**Configuration:**
- Storage location: server/uploads/
- Allowed types: PDF, TXT
- Max file size: 10MB
- Filename sanitization enabled

### Real-time Chat Service

**Responsibilities:**
- Manage WebSocket connections
- Handle room creation and joining
- Broadcast messages to room participants
- Track active participants
- Handle disconnections and reconnections

**Interface:**
```javascript
class ChatService {
  async createRoom(roomName, createdBy): Promise<{roomId}>
  async joinRoom(roomId, userId): Promise<void>
  async leaveRoom(roomId, userId): Promise<void>
  async sendMessage(roomId, userId, message): Promise<void>
  async getActiveParticipants(roomId): Promise<Array<User>>
}
```

**WebSocket Events:**
- `join-room`: User joins a study room
- `leave-room`: User leaves a study room
- `send-message`: User sends a message
- `receive-message`: Broadcast message to participants
- `user-joined`: Notify room of new participant
- `user-left`: Notify room of participant departure
- `typing`: Typing indicator

### Analytics Service

**Responsibilities:**
- Track study hours
- Record quiz performance
- Calculate average scores
- Identify weak subjects
- Maintain study streaks
- Award achievements

**Interface:**
```javascript
class AnalyticsService {
  async recordStudySession(userId, duration): Promise<void>
  async recordQuizResult(userId, quizId, score, maxScore): Promise<void>
  async getStudyMetrics(userId, dateRange): Promise<AnalyticsData>
  async updateStreak(userId): Promise<{currentStreak, longestStreak}>
  async identifyWeakSubjects(userId): Promise<Array<Subject>>
  async awardAchievement(userId, achievementType): Promise<void>
}
```

### Dashboard Service

**Responsibilities:**
- Aggregate user data for dashboard display
- Fetch recent uploads
- Retrieve AI activity history
- Calculate quick stats

**Interface:**
```javascript
class DashboardService {
  async getDashboardData(userId): Promise<DashboardData>
  async getRecentUploads(userId, limit): Promise<Array<Note>>
  async getAIActivityHistory(userId, limit): Promise<Array<Activity>>
  async getQuickStats(userId): Promise<Stats>
}
```

## Data Models

### User Model

```javascript
{
  id: Integer (Primary Key, Auto-increment),
  name: String (255, Not Null),
  email: String (255, Unique, Not Null, Indexed),
  password: String (255, Hashed, Not Null),
  profile_picture: String (500, Nullable),
  theme_preference: Enum('light', 'dark', Default: 'light'),
  created_at: Timestamp (Default: Current),
  updated_at: Timestamp (Auto-update)
}
```

**Relationships:**
- One-to-Many with Notes
- One-to-Many with Quizzes
- One-to-Many with Flashcards
- One-to-Many with Study Rooms (as creator)
- Many-to-Many with Study Rooms (as participant)
- One-to-One with Study Streaks

### Note Model

```javascript
{
  id: Integer (Primary Key, Auto-increment),
  user_id: Integer (Foreign Key → users.id, Not Null, Indexed),
  title: String (500, Not Null),
  file_path: String (1000, Nullable),
  file_type: String (50, Nullable),
  file_size: Integer (Nullable),
  extracted_text: LongText (Nullable),
  summary: LongText (Nullable),
  key_points: Text (Nullable),
  definitions: Text (Nullable),
  questions: Text (Nullable),
  created_at: Timestamp (Default: Current, Indexed),
  updated_at: Timestamp (Auto-update)
}
```

**Relationships:**
- Many-to-One with User
- One-to-Many with Quizzes
- One-to-Many with Flashcards
- One-to-Many with Revision Materials

### Quiz Model

```javascript
{
  id: Integer (Primary Key, Auto-increment),
  user_id: Integer (Foreign Key → users.id, Not Null, Indexed),
  note_id: Integer (Foreign Key → notes.id, Nullable),
  title: String (500, Nullable),
  quiz_data: JSON (Not Null),
  difficulty: Enum('easy', 'medium', 'hard', Default: 'medium'),
  quiz_type: Enum('mcq', 'true_false', 'long', 'viva', 'mixed', Default: 'mixed'),
  total_questions: Integer (Default: 0),
  score: Decimal(5,2, Nullable),
  max_score: Decimal(5,2, Nullable),
  completed: Boolean (Default: false, Indexed),
  completed_at: Timestamp (Nullable),
  created_at: Timestamp (Default: Current)
}
```

**Relationships:**
- Many-to-One with User
- Many-to-One with Note (optional)

### Flashcard Model

```javascript
{
  id: Integer (Primary Key, Auto-increment),
  user_id: Integer (Foreign Key → users.id, Not Null, Indexed),
  note_id: Integer (Foreign Key → notes.id, Nullable),
  question: String (1000, Not Null),
  answer: Text (Not Null),
  category: String (255, Nullable),
  difficulty: Enum('easy', 'medium', 'hard', Nullable),
  times_reviewed: Integer (Default: 0),
  last_reviewed: Timestamp (Nullable),
  created_at: Timestamp (Default: Current)
}
```

**Relationships:**
- Many-to-One with User
- Many-to-One with Note (optional)

### Study Room Model

```javascript
{
  id: Integer (Primary Key, Auto-increment),
  room_id: String (8, Unique, Not Null, Indexed),
  room_name: String (255, Not Null),
  created_by: Integer (Foreign Key → users.id, Not Null, Indexed),
  max_participants: Integer (Default: 50),
  is_active: Boolean (Default: true),
  created_at: Timestamp (Default: Current)
}
```

**Relationships:**
- Many-to-One with User (creator)
- One-to-Many with Room Participants
- One-to-Many with Messages

### Message Model

```javascript
{
  id: Integer (Primary Key, Auto-increment),
  room_id: Integer (Foreign Key → study_rooms.id, Not Null, Indexed),
  user_id: Integer (Foreign Key → users.id, Not Null),
  message: Text (Not Null),
  message_type: Enum('text', 'file', 'system', Default: 'text'),
  created_at: Timestamp (Default: Current, Indexed)
}
```

**Relationships:**
- Many-to-One with Study Room
- Many-to-One with User

### Analytics Model

```javascript
{
  id: Integer (Primary Key, Auto-increment),
  user_id: Integer (Foreign Key → users.id, Not Null, Indexed),
  date: Date (Not Null, Unique with user_id),
  study_hours: Decimal(5,2, Default: 0),
  quizzes_taken: Integer (Default: 0),
  quizzes_passed: Integer (Default: 0),
  average_score: Decimal(5,2, Default: 0),
  notes_uploaded: Integer (Default: 0),
  flashcards_reviewed: Integer (Default: 0),
  weak_topics: JSON (Nullable),
  created_at: Timestamp (Default: Current),
  updated_at: Timestamp (Auto-update)
}
```

**Relationships:**
- Many-to-One with User

### Study Streak Model

```javascript
{
  id: Integer (Primary Key, Auto-increment),
  user_id: Integer (Foreign Key → users.id, Not Null, Unique),
  current_streak: Integer (Default: 0),
  longest_streak: Integer (Default: 0),
  last_activity_date: Date (Nullable)
}
```

**Relationships:**
- One-to-One with User

### Database Indexing Strategy

**Primary Indexes:**
- All primary keys (id columns)
- Unique constraints (email, room_id, user_date combinations)

**Secondary Indexes:**
- users.email (for login queries)
- notes.user_id (for user's notes retrieval)
- notes.created_at (for chronological sorting)
- quizzes.user_id (for user's quizzes)
- quizzes.completed (for filtering completed/incomplete)
- flashcards.user_id (for user's flashcards)
- study_rooms.room_id (for room lookup)
- messages.room_id (for room message retrieval)
- messages.created_at (for chronological message ordering)
- analytics.user_id (for user analytics)
- analytics.date (for date-range queries)


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: User Registration with Password Hashing

*For any* valid registration data (name, email, password), when a new user account is created, the system SHALL store the password in bcrypt-hashed format and NOT in plaintext.

**Validates: Requirements 1.1**

### Property 2: JWT Token Generation for Valid Credentials

*For any* valid user credentials (email and password), when authentication succeeds, the system SHALL generate a valid JWT token that can be successfully validated.

**Validates: Requirements 1.2**

### Property 3: Protected Route Authorization

*For any* protected API endpoint and any invalid or missing JWT token (expired, malformed, or absent), the system SHALL reject the request with an authentication error.

**Validates: Requirements 1.3, 17.5**

### Property 4: Password Length Validation

*For any* password string, the system SHALL accept passwords with 8 or more characters and reject passwords with fewer than 8 characters during registration.

**Validates: Requirements 1.5**

### Property 5: Email Uniqueness Enforcement

*For any* email address that already exists in the system, when a registration attempt is made with that email, the system SHALL reject the registration with a duplicate account error.

**Validates: Requirements 1.6**

### Property 6: File Type Validation

*For any* uploaded file, the system SHALL accept only PDF and supported text formats, and reject all other file types with a validation error.

**Validates: Requirements 2.1, 17.2**

### Property 7: File Upload Error Handling

*For any* file upload failure scenario (invalid type, size exceeded, corrupted file), the system SHALL return a descriptive error message indicating the specific failure reason.

**Validates: Requirements 2.5**

### Property 8: File-User Association

*For any* file uploaded by any authenticated user, the system SHALL associate the file metadata with the correct user ID in the database.

**Validates: Requirements 2.6**

### Property 9: AI Service Error Handling

*For any* AI service failure (timeout, API error, invalid response), the system SHALL return an appropriate error message and log the failure details without crashing.

**Validates: Requirements 3.5, 6.5**

### Property 10: Quiz Analytics Recording

*For any* completed quiz with any score value, the Analytics_Engine SHALL correctly record the score, update the user's quiz count, and calculate the updated average score.

**Validates: Requirements 4.7**

### Property 11: PDF Export Generation

*For any* exportable content (summaries, quizzes, flashcards, revision sheets, PYQ analysis), the system SHALL generate a properly formatted PDF file with correct headings, spacing, and content structure.

**Validates: Requirements 5.6, 10.6, 11.4, 12.1, 12.2, 12.3, 12.4**

### Property 12: PDF Generation Error Handling

*For any* PDF generation failure, the system SHALL return an error message indicating the failure reason without exposing internal system details.

**Validates: Requirements 12.5**

### Property 13: Unique Room Identifier Generation

*For any* study room creation, the system SHALL generate a unique room identifier that does not collide with any existing room identifier in the system.

**Validates: Requirements 7.1**

### Property 14: Room Joining Logic

*For any* valid room identifier and any authenticated user, when the user joins the room, the system SHALL add the user to the room's participant list.

**Validates: Requirements 7.2**

### Property 15: Note Sharing Access Control

*For any* note shared in any study room, all participants in that room SHALL have access to view the shared note.

**Validates: Requirements 7.5**

### Property 16: Room Leaving Logic

*For any* user in any study room, when the user leaves the room, the system SHALL remove the user from the room's participant list.

**Validates: Requirements 7.6**

### Property 17: Study Hours Tracking

*For any* study session with any duration, the Analytics_Engine SHALL correctly accumulate the total study hours for the user.

**Validates: Requirements 9.1**

### Property 18: Quiz Performance Tracking

*For any* sequence of quiz completions over time, the Analytics_Engine SHALL correctly track scores and calculate performance trends.

**Validates: Requirements 9.2**

### Property 19: Upload Count Tracking

*For any* sequence of file uploads, the Analytics_Engine SHALL maintain an accurate count of uploaded study materials for the user.

**Validates: Requirements 9.3**

### Property 20: Weak Subject Identification

*For any* set of quiz performance data and study time allocations, the Analytics_Engine SHALL correctly identify subjects with below-average performance as weak subjects.

**Validates: Requirements 9.5**

### Property 21: Study Streak Calculation

*For any* sequence of user activity dates, the system SHALL correctly calculate the current streak (consecutive days) and longest streak, resetting the current streak when a day is missed.

**Validates: Requirements 9.6, 16.1**

### Property 22: Theme Preference Persistence

*For any* theme selection (light or dark) by any user, the system SHALL persist the preference and restore it across all subsequent sessions.

**Validates: Requirements 14.2**

### Property 23: Unread Notification Count

*For any* set of notifications (read and unread), the system SHALL display an accurate count of unread notifications.

**Validates: Requirements 15.4**

### Property 24: Achievement Badge Awarding

*For any* user activity that reaches a defined milestone (first upload, 10 quizzes completed, 7-day streak, etc.), the system SHALL award the corresponding achievement badge exactly once.

**Validates: Requirements 16.2**

### Property 25: Leaderboard Ranking Correctness

*For any* set of user metrics (study hours or quiz scores), the leaderboard SHALL display users in correct descending order by the selected metric.

**Validates: Requirements 16.3**

### Property 26: SQL Injection Prevention

*For any* user input containing SQL injection patterns (e.g., `'; DROP TABLE--`, `' OR '1'='1`), the system SHALL sanitize or reject the input before executing database queries.

**Validates: Requirements 17.1**

### Property 27: Content Sanitization

*For any* user-generated content containing potentially malicious code (scripts, HTML tags), the system SHALL sanitize the content before storing it in the database.

**Validates: Requirements 17.3**

### Property 28: Input Validation Error Handling

*For any* invalid input detected during validation, the system SHALL return a validation error message and NOT process the request further.

**Validates: Requirements 17.6**

### Property 29: Voice Recognition Error Handling

*For any* voice recognition failure, the system SHALL display an error message and provide a retry option without crashing the application.

**Validates: Requirements 18.3**

## Error Handling

### Error Categories

**Authentication Errors:**
- Invalid credentials (401 Unauthorized)
- Missing or expired JWT token (401 Unauthorized)
- Duplicate email registration (400 Bad Request)
- Insufficient password length (400 Bad Request)

**File Upload Errors:**
- Invalid file type (400 Bad Request)
- File size exceeds limit (413 Payload Too Large)
- File parsing failure (500 Internal Server Error)
- Storage failure (500 Internal Server Error)

**AI Service Errors:**
- API timeout (504 Gateway Timeout)
- API rate limit exceeded (429 Too Many Requests)
- Invalid AI response (500 Internal Server Error)
- Service unavailable (503 Service Unavailable)

**Database Errors:**
- Connection failure (500 Internal Server Error)
- Query execution failure (500 Internal Server Error)
- Constraint violation (400 Bad Request)
- Transaction rollback (500 Internal Server Error)

**Validation Errors:**
- Missing required fields (400 Bad Request)
- Invalid data format (400 Bad Request)
- SQL injection attempt (400 Bad Request)
- XSS attempt (400 Bad Request)

**Real-time Communication Errors:**
- WebSocket connection failure (500 Internal Server Error)
- Room not found (404 Not Found)
- User not authorized for room (403 Forbidden)
- Message broadcast failure (500 Internal Server Error)

### Error Response Format

All API errors follow a consistent JSON structure:

```json
{
  "success": false,
  "message": "Human-readable error description",
  "error": {
    "code": "ERROR_CODE",
    "details": "Additional technical details (development only)"
  }
}
```

### Error Logging Strategy

**Client-Side:**
- Log errors to browser console in development mode
- Send critical errors to error tracking service (e.g., Sentry) in production
- Display user-friendly error messages in UI

**Server-Side:**
- Log all errors with timestamp, user ID, request details, and stack trace
- Use structured logging (JSON format) for easy parsing
- Separate log levels: ERROR, WARN, INFO, DEBUG
- Rotate log files daily to prevent disk space issues
- Send critical errors to monitoring service (e.g., Sentry, CloudWatch)

### Retry Logic

**AI Service Requests:**
- Retry up to 3 times with exponential backoff (1s, 2s, 4s)
- Timeout after 30 seconds per attempt
- Return error to user after all retries exhausted

**Database Operations:**
- Retry transient errors (connection timeout) up to 2 times
- Do not retry constraint violations or syntax errors
- Use connection pooling to minimize connection failures

**WebSocket Reconnection:**
- Attempt automatic reconnection on disconnect
- Use exponential backoff (1s, 2s, 4s, 8s, 16s, max 30s)
- Notify user after 5 failed reconnection attempts

### Graceful Degradation

**AI Service Unavailable:**
- Display cached summaries if available
- Allow manual note-taking and flashcard creation
- Queue AI requests for processing when service recovers

**Database Connection Issues:**
- Display cached dashboard data
- Prevent data modification operations
- Show maintenance message to users

**WebSocket Connection Issues:**
- Fall back to HTTP polling for messages (every 5 seconds)
- Display connection status indicator to users
- Automatically upgrade to WebSocket when connection restored

## Testing Strategy

### Testing Approach

The MindMesh platform requires a comprehensive testing strategy that combines multiple testing methodologies to ensure correctness, reliability, and maintainability.

### Unit Testing

**Scope:**
- Individual functions and methods in isolation
- Business logic components (authentication, validation, analytics calculations)
- Utility functions (date formatting, string manipulation, data transformation)
- Error handling logic

**Framework:**
- Backend: Jest or Mocha with Chai
- Frontend: Jest with React Testing Library

**Coverage Goals:**
- Minimum 80% code coverage for business logic
- 100% coverage for critical security functions (authentication, validation, sanitization)

**Example Unit Tests:**
- Password hashing and verification
- JWT token generation and validation
- Email format validation
- File type validation
- Study streak calculation
- Weak subject identification algorithm
- Leaderboard ranking logic
- Notification count calculation

### Property-Based Testing

**Applicability Assessment:**

Property-based testing IS appropriate for this platform's core business logic components. While many features involve external services (Groq AI, database, WebSocket), the platform contains significant testable logic including:
- Input validation and sanitization
- Analytics calculations and aggregations
- Authentication and authorization logic
- Data transformation and formatting
- Business rule enforcement

**Framework:**
- Backend: fast-check (JavaScript/TypeScript property-based testing library)
- Minimum 100 iterations per property test

**Property Test Implementation:**

Each correctness property defined in this document SHALL be implemented as a property-based test with the following tag format:

```javascript
// Feature: mindmesh-ai-study-platform, Property 1: User Registration with Password Hashing
test('property: user registration hashes passwords', () => {
  fc.assert(
    fc.property(
      fc.record({
        name: fc.string({ minLength: 1, maxLength: 255 }),
        email: fc.emailAddress(),
        password: fc.string({ minLength: 8, maxLength: 100 })
      }),
      async (userData) => {
        const result = await authService.register(userData);
        const storedUser = await db.getUserByEmail(userData.email);
        
        // Password should be hashed, not plaintext
        expect(storedUser.password).not.toBe(userData.password);
        expect(storedUser.password).toMatch(/^\$2[aby]\$\d{2}\$/); // bcrypt format
      }
    ),
    { numRuns: 100 }
  );
});
```

**Property Test Coverage:**

All 29 correctness properties SHALL be implemented as property-based tests:
- Properties 1-6: Authentication and authorization
- Properties 7-9: File handling and error management
- Properties 10-12: AI integration and PDF generation
- Properties 13-16: Study room collaboration
- Properties 17-21: Analytics and tracking
- Properties 22-25: User preferences and gamification
- Properties 26-29: Security and error handling

**Generator Strategies:**

- **Valid user data**: Random names, valid email formats, passwords 8-100 chars
- **Invalid tokens**: Expired tokens, malformed tokens, missing tokens, wrong signatures
- **File uploads**: Various file types, sizes, content structures
- **Quiz data**: Random scores (0-100), question counts, difficulty levels
- **Activity sequences**: Random date sequences for streak calculation
- **SQL injection patterns**: Common injection strings, edge cases
- **Room identifiers**: Random 8-character alphanumeric strings

### Integration Testing

**Scope:**
- API endpoint testing with database interactions
- AI service integration (Groq API) with mocked responses
- File upload and PDF parsing workflows
- WebSocket communication flows
- Authentication middleware integration

**Framework:**
- Supertest for API endpoint testing
- Mock Groq API responses for predictable testing
- Test database with seed data

**Example Integration Tests:**
- Complete user registration flow (API → Database)
- File upload → PDF parsing → AI summarization → Database storage
- Quiz generation → Completion → Analytics update
- Study room creation → User joining → Message sending → Broadcasting
- Authentication → Protected route access

### End-to-End Testing

**Scope:**
- Complete user workflows from UI to database
- Multi-user collaboration scenarios
- Real-time communication testing

**Framework:**
- Cypress or Playwright for browser automation

**Example E2E Tests:**
- User registration → Login → Upload PDF → Generate summary → View dashboard
- Create study room → Invite participant → Send messages → Share notes
- Complete quiz → View analytics → Check leaderboard
- Generate flashcards → Review → Export PDF

### Performance Testing

**Scope:**
- API response times under load
- Database query performance
- WebSocket connection scalability
- AI service request handling

**Tools:**
- Apache JMeter or Artillery for load testing
- Database query profiling

**Performance Targets:**
- API endpoints: < 200ms response time (95th percentile)
- Database queries: < 100ms execution time
- WebSocket message delivery: < 1 second
- AI service requests: < 30 seconds (with timeout)

### Security Testing

**Scope:**
- SQL injection prevention
- XSS attack prevention
- CSRF protection
- JWT token security
- File upload security
- Rate limiting effectiveness

**Tools:**
- OWASP ZAP for vulnerability scanning
- Manual penetration testing

**Security Test Cases:**
- Attempt SQL injection in all input fields
- Attempt XSS in user-generated content
- Test JWT token expiration and validation
- Test file upload with malicious files
- Test rate limiting on API endpoints

### Accessibility Testing

**Scope:**
- WCAG 2.1 Level AA compliance
- Keyboard navigation
- Screen reader compatibility
- Color contrast ratios

**Tools:**
- axe DevTools for automated accessibility testing
- Manual testing with screen readers (NVDA, JAWS)

**Note:** Full WCAG validation requires manual testing with assistive technologies and expert accessibility review.

### Test Data Management

**Strategy:**
- Use factory functions to generate test data
- Seed test database with realistic data
- Clean up test data after each test run
- Use separate test database from development/production

**Example Test Data Factories:**
```javascript
const userFactory = () => ({
  name: faker.name.fullName(),
  email: faker.internet.email(),
  password: faker.internet.password({ length: 12 })
});

const noteFactory = (userId) => ({
  user_id: userId,
  title: faker.lorem.sentence(),
  extracted_text: faker.lorem.paragraphs(5),
  file_type: 'pdf'
});
```

### Continuous Integration

**CI Pipeline:**
1. Run linting (ESLint, Prettier)
2. Run unit tests with coverage report
3. Run property-based tests (100 iterations)
4. Run integration tests
5. Run security scans
6. Build application
7. Run E2E tests (on staging environment)

**CI Tools:**
- GitHub Actions, GitLab CI, or Jenkins
- Automated testing on every pull request
- Block merge if tests fail or coverage drops below threshold

### Test Maintenance

**Best Practices:**
- Keep tests simple and focused
- Use descriptive test names
- Avoid test interdependencies
- Update tests when requirements change
- Refactor tests alongside production code
- Document complex test scenarios

### Testing Anti-Patterns to Avoid

- Testing implementation details instead of behavior
- Overly complex test setup
- Tests that depend on external services without mocks
- Flaky tests that pass/fail randomly
- Tests that take too long to run
- Duplicate test coverage

