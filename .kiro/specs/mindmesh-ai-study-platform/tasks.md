# Implementation Plan: MindMesh AI Study Platform

## Overview

This implementation plan breaks down the MindMesh AI-powered collaborative study ecosystem into discrete coding tasks. The platform uses the MERN stack (MySQL variant) with Node.js/Express backend, React frontend, MySQL database, and Groq AI integration. Tasks are organized to build incrementally, starting with core infrastructure, then authentication, file handling, AI features, real-time collaboration, analytics, and finally UI polish.

## Tasks

- [ ] 1. Set up project infrastructure and core dependencies
  - Initialize Node.js/Express backend with required packages (express, mysql2, bcrypt, jsonwebtoken, multer, pdf-parse, axios, socket.io, express-validator, helmet, express-rate-limit)
  - Initialize React frontend with required packages (react, react-router-dom, axios, socket.io-client, framer-motion, tailwind CSS)
  - Create MySQL database schema with all tables (users, notes, quizzes, flashcards, study_rooms, room_participants, messages, analytics, study_streaks, achievements, notifications)
  - Set up environment configuration files (.env) for API keys, database credentials, JWT secret
  - Configure database connection pooling with mysql2
  - Set up CORS, security headers (helmet), and rate limiting middleware
  - _Requirements: 17.4, 17.5_

- [ ] 2. Implement authentication and authorization system
  - [ ] 2.1 Create user registration endpoint with password hashing
    - Implement POST /api/auth/register endpoint
    - Validate email format, password length (min 8 characters), and required fields
    - Hash passwords using bcrypt with salt rounds of 10
    - Check for duplicate email addresses before insertion
    - Store user data in users table
    - _Requirements: 1.1, 1.5, 1.6_

  - [ ]* 2.2 Write property test for user registration with password hashing
    - **Property 1: User Registration with Password Hashing**
    - **Validates: Requirements 1.1**
    - Generate random valid user data (name, email, password ≥8 chars)
    - Verify stored password is bcrypt-hashed, not plaintext
    - Verify bcrypt format pattern matches /^\$2[aby]\$\d{2}\$/

  - [ ] 2.3 Create user login endpoint with JWT generation
    - Implement POST /api/auth/login endpoint
    - Verify email and password against database
    - Generate JWT token with 7-day expiration on successful authentication
    - Return token and user data (excluding password) in response
    - _Requirements: 1.2_

  - [ ]* 2.4 Write property test for JWT token generation
    - **Property 2: JWT Token Generation for Valid Credentials**
    - **Validates: Requirements 1.2**
    - Generate random valid credentials
    - Verify JWT token is generated and can be successfully validated
    - Verify token contains correct user ID and email

  - [ ] 2.5 Create authentication middleware for protected routes
    - Implement JWT verification middleware
    - Extract token from Authorization header
    - Validate token signature and expiration
    - Attach decoded user data to request object
    - Return 401 error for invalid/missing/expired tokens
    - _Requirements: 1.3, 17.5_

  - [ ]* 2.6 Write property test for protected route authorization
    - **Property 3: Protected Route Authorization**
    - **Validates: Requirements 1.3, 17.5**
    - Generate random invalid tokens (expired, malformed, missing)
    - Verify all protected endpoints reject requests with authentication error

  - [ ] 2.7 Create logout endpoint and user profile update
    - Implement POST /api/auth/logout endpoint (client-side token removal)
    - Implement PUT /api/auth/profile endpoint for profile updates
    - Validate and update user name, profile picture, theme preference
    - _Requirements: 1.4, 14.2_

  - [ ]* 2.8 Write unit tests for authentication edge cases
    - Test password length validation (reject <8 chars, accept ≥8 chars)
    - Test email uniqueness enforcement
    - Test invalid login credentials
    - Test token expiration handling
    - _Requirements: 1.5, 1.6_

- [ ] 3. Checkpoint - Verify authentication system
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 4. Implement file upload and PDF parsing
  - [ ] 4.1 Create file upload endpoint with validation
    - Implement POST /api/notes/upload endpoint with multer middleware
    - Validate file type (PDF, TXT only) and size (max 10MB)
    - Generate unique filenames and store in server/uploads/ directory
    - Store file metadata in notes table with user association
    - _Requirements: 2.1, 2.2, 2.3, 2.6_

  - [ ]* 4.2 Write property test for file type validation
    - **Property 6: File Type Validation**
    - **Validates: Requirements 2.1, 17.2**
    - Generate random file types (PDF, TXT, JPG, EXE, etc.)
    - Verify system accepts only PDF and TXT, rejects all others

  - [ ] 4.3 Implement PDF text extraction service
    - Create PDFParser utility using pdf-parse library
    - Extract text content from uploaded PDF files
    - Handle multi-page documents
    - Store extracted text in notes.extracted_text column
    - _Requirements: 2.4_

  - [ ]* 4.4 Write property test for file upload error handling
    - **Property 7: File Upload Error Handling**
    - **Validates: Requirements 2.5**
    - Generate various failure scenarios (invalid type, size exceeded, corrupted)
    - Verify descriptive error messages are returned for each scenario

  - [ ]* 4.5 Write property test for file-user association
    - **Property 8: File-User Association**
    - **Validates: Requirements 2.6**
    - Upload files with different authenticated users
    - Verify each file is correctly associated with the uploader's user ID

- [ ] 5. Implement Groq AI service integration
  - [ ] 5.1 Create Groq API service wrapper
    - Create GroqService utility with axios for API communication
    - Configure API endpoint, model (llama-3.3-70b-versatile), and authentication
    - Implement retry logic (3 attempts with exponential backoff)
    - Set timeout to 30 seconds per request
    - Truncate input text to 8000 characters
    - _Requirements: 3.5, 6.5_

  - [ ] 5.2 Implement AI content summarization endpoints
    - Implement POST /api/ai/summarize endpoint for summary generation
    - Implement POST /api/ai/key-points endpoint for key point extraction
    - Implement POST /api/ai/definitions endpoint for definition extraction
    - Implement POST /api/ai/questions endpoint for question generation
    - Store AI-generated content in notes table (summary, key_points, definitions, questions columns)
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.6_

  - [ ]* 5.3 Write property test for AI service error handling
    - **Property 9: AI Service Error Handling**
    - **Validates: Requirements 3.5, 6.5**
    - Simulate AI service failures (timeout, API error, invalid response)
    - Verify appropriate error messages are returned without crashes

  - [ ] 5.4 Implement AI quiz generation endpoint
    - Implement POST /api/quizzes/generate endpoint
    - Accept parameters: text, difficulty (easy/medium/hard), count, type (mcq/true_false/long/viva/mixed)
    - Generate quiz questions using Groq AI
    - Store quiz data in quizzes table with JSON format
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_

  - [ ] 5.5 Implement quiz completion and scoring endpoint
    - Implement POST /api/quizzes/:id/complete endpoint
    - Accept user answers and calculate score
    - Update quiz record with score, max_score, completed status, and completion timestamp
    - Trigger analytics update for quiz performance
    - _Requirements: 4.7_

  - [ ]* 5.6 Write property test for quiz analytics recording
    - **Property 10: Quiz Analytics Recording**
    - **Validates: Requirements 4.7**
    - Generate random quiz completions with various scores
    - Verify score recording, quiz count increment, and average score calculation

  - [ ] 5.7 Implement AI flashcard generation endpoint
    - Implement POST /api/flashcards/generate endpoint
    - Generate question-answer pairs from study material using Groq AI
    - Store flashcards in flashcards table with user and note associations
    - _Requirements: 5.1, 5.2_

  - [ ] 5.8 Implement AI doubt solver endpoint
    - Implement POST /api/doubts/solve endpoint
    - Accept question and mode (simple/detailed/exam)
    - Generate appropriate answer based on selected mode
    - Store question-answer history in doubts table
    - _Requirements: 6.1, 6.2, 6.3, 6.4_

- [ ] 6. Checkpoint - Verify AI integration
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 7. Implement real-time study room collaboration
  - [ ] 7.1 Set up Socket.io WebSocket server
    - Initialize Socket.io server with Express app
    - Configure CORS for WebSocket connections
    - Implement connection and disconnection event handlers
    - _Requirements: 19.1, 19.2, 19.3_

  - [ ] 7.2 Create study room creation and management endpoints
    - Implement POST /api/rooms/create endpoint
    - Generate unique 8-character room identifier
    - Store room data in study_rooms table with creator user ID
    - Implement GET /api/rooms/:roomId endpoint to fetch room details
    - _Requirements: 7.1_

  - [ ]* 7.3 Write property test for unique room identifier generation
    - **Property 13: Unique Room Identifier Generation**
    - **Validates: Requirements 7.1**
    - Generate multiple room identifiers
    - Verify no collisions occur with existing room IDs

  - [ ] 7.4 Implement room joining and leaving logic
    - Implement WebSocket event handler for 'join-room'
    - Add user to room_participants table
    - Broadcast 'user-joined' event to all room participants
    - Implement WebSocket event handler for 'leave-room'
    - Remove user from room_participants table
    - Broadcast 'user-left' event to remaining participants
    - _Requirements: 7.2, 7.6_

  - [ ]* 7.5 Write property test for room joining logic
    - **Property 14: Room Joining Logic**
    - **Validates: Requirements 7.2**
    - Generate random room IDs and user IDs
    - Verify users are correctly added to participant lists

  - [ ]* 7.6 Write property test for room leaving logic
    - **Property 16: Room Leaving Logic**
    - **Validates: Requirements 7.6**
    - Simulate users leaving rooms
    - Verify users are correctly removed from participant lists

  - [ ] 7.7 Implement real-time chat messaging
    - Implement WebSocket event handler for 'send-message'
    - Store message in messages table with room_id, user_id, and timestamp
    - Broadcast 'receive-message' event to all room participants
    - Implement typing indicator with 'typing' event
    - Display message delivery status
    - _Requirements: 7.3, 7.4, 19.1, 19.4, 19.5_

  - [ ] 7.8 Implement note sharing in study rooms
    - Implement POST /api/rooms/:roomId/share-note endpoint
    - Create room_shared_notes table entry linking note to room
    - Broadcast note share event to all room participants
    - Implement GET /api/rooms/:roomId/shared-notes endpoint
    - _Requirements: 7.5_

  - [ ]* 7.9 Write property test for note sharing access control
    - **Property 15: Note Sharing Access Control**
    - **Validates: Requirements 7.5**
    - Share notes in various rooms
    - Verify all room participants have access to shared notes

  - [ ] 7.10 Implement active participants tracking
    - Track connected users per room in memory (Map or Redis)
    - Implement GET /api/rooms/:roomId/participants endpoint
    - Update participant list on join/leave events
    - _Requirements: 7.7_

- [ ] 8. Implement analytics and progress tracking
  - [ ] 8.1 Create analytics recording service
    - Implement AnalyticsService utility for metric tracking
    - Create functions to record study hours, quiz results, uploads
    - Update or insert daily analytics records in analytics table
    - _Requirements: 9.1, 9.2, 9.3, 9.7_

  - [ ]* 8.2 Write property test for study hours tracking
    - **Property 17: Study Hours Tracking**
    - **Validates: Requirements 9.1**
    - Generate random study session durations
    - Verify total study hours are correctly accumulated

  - [ ]* 8.3 Write property test for quiz performance tracking
    - **Property 18: Quiz Performance Tracking**
    - **Validates: Requirements 9.2**
    - Generate sequences of quiz completions over time
    - Verify scores and performance trends are correctly tracked

  - [ ]* 8.4 Write property test for upload count tracking
    - **Property 19: Upload Count Tracking**
    - **Validates: Requirements 9.3**
    - Generate sequences of file uploads
    - Verify upload counts are accurately maintained

  - [ ] 8.5 Implement weak subject identification algorithm
    - Analyze quiz performance data grouped by subject
    - Calculate average scores per subject
    - Identify subjects with below-average performance
    - Store weak topics in analytics.weak_topics JSON column
    - _Requirements: 9.5_

  - [ ]* 8.6 Write property test for weak subject identification
    - **Property 20: Weak Subject Identification**
    - **Validates: Requirements 9.5**
    - Generate quiz performance data with varying subject scores
    - Verify subjects with below-average performance are correctly identified

  - [ ] 8.7 Implement study streak tracking
    - Create study_streaks table management functions
    - Calculate current streak based on consecutive activity days
    - Track longest streak achieved
    - Update streak on each user activity
    - Reset current streak when a day is missed
    - _Requirements: 9.6, 16.1_

  - [ ]* 8.8 Write property test for study streak calculation
    - **Property 21: Study Streak Calculation**
    - **Validates: Requirements 9.6, 16.1**
    - Generate sequences of activity dates (consecutive and with gaps)
    - Verify current streak and longest streak are correctly calculated
    - Verify streak resets when a day is missed

  - [ ] 8.9 Create analytics dashboard endpoint
    - Implement GET /api/analytics/dashboard endpoint
    - Aggregate study hours, quiz stats, upload counts, weak subjects
    - Return performance graphs data for Chart.js/Recharts
    - Include date range filtering
    - _Requirements: 9.4_

- [ ] 9. Implement AI study planner and PYQ analysis
  - [ ] 9.1 Create AI study plan generation endpoint
    - Implement POST /api/study-plans/generate endpoint
    - Accept syllabus topics, exam dates, and weak subjects
    - Generate personalized timetable using Groq AI
    - Allocate more time to weak subjects
    - Store study plan in study_plans table
    - _Requirements: 8.1, 8.2, 8.3_

  - [ ] 9.2 Implement study plan modification endpoint
    - Implement PUT /api/study-plans/:id endpoint
    - Accept updated parameters (topics, dates, weak subjects)
    - Regenerate study plan with new parameters
    - _Requirements: 8.4_

  - [ ] 9.3 Create PYQ analysis endpoint
    - Implement POST /api/pyq/analyze endpoint
    - Extract questions and topics from uploaded PYQ papers
    - Identify repeated topics across multiple years using Groq AI
    - Predict important units based on frequency analysis
    - Generate expected questions based on patterns
    - _Requirements: 10.1, 10.2, 10.3, 10.4_

  - [ ] 9.4 Implement PYQ visualization and export
    - Create endpoint to return PYQ analysis with topic frequency data
    - Implement PDF export for PYQ analysis report
    - _Requirements: 10.5, 10.6_

- [ ] 10. Implement revision mode and PDF export
  - [ ] 10.1 Create revision material generation endpoints
    - Implement POST /api/revision/one-shot endpoint for ultra-condensed summaries
    - Implement POST /api/revision/rapid endpoint for bullet-point notes
    - Implement POST /api/revision/formulas endpoint for formula sheet extraction
    - Store revision materials in revision_materials table
    - _Requirements: 11.1, 11.2, 11.3, 11.5_

  - [ ] 10.2 Implement PDF export service
    - Create PDFExportService utility using a PDF generation library (e.g., pdfkit or puppeteer)
    - Format content with proper headings, spacing, and readability
    - Implement export endpoints for summaries, quizzes, flashcards, revision sheets
    - _Requirements: 5.6, 11.4, 12.1, 12.2, 12.3, 12.4_

  - [ ]* 10.3 Write property test for PDF export generation
    - **Property 11: PDF Export Generation**
    - **Validates: Requirements 5.6, 10.6, 11.4, 12.1, 12.2, 12.3, 12.4**
    - Generate various exportable content types
    - Verify PDFs are properly formatted with correct structure

  - [ ]* 10.4 Write property test for PDF generation error handling
    - **Property 12: PDF Generation Error Handling**
    - **Validates: Requirements 12.5**
    - Simulate PDF generation failures
    - Verify error messages are returned without exposing internal details

- [ ] 11. Checkpoint - Verify backend features
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 12. Implement gamification and leaderboard
  - [ ] 12.1 Create achievement badge system
    - Define achievement types (first upload, 10 quizzes, 7-day streak, etc.)
    - Create achievements table with user associations
    - Implement badge awarding logic triggered by user activities
    - Ensure each badge is awarded only once per user
    - _Requirements: 16.2_

  - [ ]* 12.2 Write property test for achievement badge awarding
    - **Property 24: Achievement Badge Awarding**
    - **Validates: Requirements 16.2**
    - Simulate milestone activities
    - Verify badges are awarded exactly once per milestone

  - [ ] 12.3 Implement leaderboard endpoints
    - Implement GET /api/leaderboard/study-hours endpoint
    - Implement GET /api/leaderboard/quiz-scores endpoint
    - Query analytics table and rank users by selected metric
    - Return top users in descending order
    - Update rankings in real-time as activities complete
    - _Requirements: 16.3, 16.4_

  - [ ]* 12.4 Write property test for leaderboard ranking correctness
    - **Property 25: Leaderboard Ranking Correctness**
    - **Validates: Requirements 16.3**
    - Generate random user metrics (study hours, quiz scores)
    - Verify leaderboard displays users in correct descending order

  - [ ] 12.5 Implement user profile badge display
    - Add endpoint to fetch user's earned badges
    - Include badge data in user profile response
    - _Requirements: 16.5_

- [ ] 13. Implement notification system
  - [ ] 13.1 Create notification storage and delivery
    - Create notifications table with user_id, type, message, read status
    - Implement POST /api/notifications endpoint to create notifications
    - Implement GET /api/notifications endpoint to fetch user notifications
    - Implement PUT /api/notifications/:id/read endpoint to mark as read
    - _Requirements: 15.1, 15.2, 15.3_

  - [ ] 13.2 Implement notification triggers
    - Trigger notification on study room message receipt
    - Trigger notification on quiz completion
    - Trigger notification on study plan milestone
    - _Requirements: 15.1, 15.2, 15.3_

  - [ ] 13.3 Implement unread notification count
    - Add endpoint to return count of unread notifications
    - Display count in navigation bar
    - _Requirements: 15.4_

  - [ ]* 13.4 Write property test for unread notification count
    - **Property 23: Unread Notification Count**
    - **Validates: Requirements 15.4**
    - Generate sets of read and unread notifications
    - Verify accurate count of unread notifications

  - [ ] 13.5 Implement notification navigation
    - Handle notification click events to navigate to relevant content
    - _Requirements: 15.5_

- [ ] 14. Implement security and input validation
  - [ ] 14.1 Create input validation middleware
    - Use express-validator for all API endpoints
    - Validate required fields, data types, and formats
    - Sanitize user inputs to prevent XSS attacks
    - Return validation errors with descriptive messages
    - _Requirements: 17.3, 17.6_

  - [ ]* 14.2 Write property test for SQL injection prevention
    - **Property 26: SQL Injection Prevention**
    - **Validates: Requirements 17.1**
    - Generate inputs with SQL injection patterns
    - Verify inputs are sanitized or rejected before database queries

  - [ ]* 14.3 Write property test for content sanitization
    - **Property 27: Content Sanitization**
    - **Validates: Requirements 17.3**
    - Generate user content with malicious code (scripts, HTML tags)
    - Verify content is sanitized before storage

  - [ ]* 14.4 Write property test for input validation error handling
    - **Property 28: Input Validation Error Handling**
    - **Validates: Requirements 17.6**
    - Generate various invalid inputs
    - Verify validation errors are returned without further processing

  - [ ] 14.5 Implement rate limiting
    - Configure express-rate-limit for API endpoints
    - Set appropriate limits for different endpoint types
    - Return 429 status for rate limit violations
    - _Requirements: 17.5_

- [ ] 15. Build React frontend - Authentication and routing
  - [ ] 15.1 Set up React app structure and routing
    - Initialize React app with React Router
    - Create route structure (/, /login, /register, /dashboard, /notes, /quizzes, /flashcards, /doubts, /rooms, /analytics, /profile)
    - Set up protected route wrapper component
    - Configure Tailwind CSS with glassmorphism utilities
    - _Requirements: 13.6_

  - [ ] 15.2 Create authentication pages
    - Build registration form with validation (name, email, password ≥8 chars)
    - Build login form with email and password fields
    - Implement form submission with axios to backend API
    - Store JWT token in localStorage on successful authentication
    - Redirect to dashboard after login
    - _Requirements: 1.1, 1.2, 1.5_

  - [ ] 15.3 Create authentication context and protected routes
    - Create AuthContext with login, logout, and user state
    - Implement protected route component that checks JWT token
    - Redirect to login if token is missing or invalid
    - Attach Authorization header to all axios requests
    - _Requirements: 1.3, 1.4_

  - [ ]* 15.4 Write property test for password length validation
    - **Property 4: Password Length Validation**
    - **Validates: Requirements 1.5**
    - Generate passwords of various lengths
    - Verify passwords ≥8 chars are accepted, <8 chars are rejected

  - [ ]* 15.5 Write property test for email uniqueness enforcement
    - **Property 5: Email Uniqueness Enforcement**
    - **Validates: Requirements 1.6**
    - Attempt registration with existing emails
    - Verify duplicate account errors are returned

- [ ] 16. Build React frontend - Dashboard and file upload
  - [ ] 16.1 Create dashboard page
    - Display personalized welcome message with user name
    - Show recent uploads with timestamps and file names
    - Show AI activity history (summaries, quizzes, questions)
    - Display quick action buttons (upload, generate quiz, ask doubt)
    - Show study analytics cards (study hours, quiz scores, upload count)
    - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5_

  - [ ] 16.2 Create file upload component
    - Build file upload form with drag-and-drop support
    - Validate file type (PDF, TXT) and size (max 10MB) on client side
    - Display upload progress indicator
    - Show success/error messages after upload
    - Refresh notes list after successful upload
    - _Requirements: 2.1, 2.3_

  - [ ] 16.3 Create notes list and detail pages
    - Display list of uploaded notes with titles and dates
    - Implement note detail view showing extracted text
    - Add buttons to generate summary, key points, definitions, questions
    - Display AI-generated content when available
    - _Requirements: 3.1, 3.2, 3.3, 3.4_

- [ ] 17. Build React frontend - Quiz and flashcard features
  - [ ] 17.1 Create quiz generation page
    - Build form to select note, difficulty, count, and type
    - Submit quiz generation request to backend
    - Display loading indicator during AI processing
    - Navigate to quiz taking page after generation
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

  - [ ] 17.2 Create quiz taking interface
    - Display quiz questions one at a time or all at once
    - Implement answer selection for MCQ and True/False
    - Implement text input for long-form and viva questions
    - Calculate and display score after submission
    - Show correct answers and explanations
    - _Requirements: 4.6, 4.7_

  - [ ] 17.3 Create flashcard generation and review page
    - Build flashcard generation form with note selection
    - Display flashcards with flip animation (question → answer)
    - Implement navigation between flashcards (next, previous)
    - Track review count and last reviewed date
    - Add option to create custom flashcards manually
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

  - [ ] 17.4 Implement PDF export for flashcards
    - Add export button to flashcard page
    - Request PDF generation from backend
    - Download generated PDF file
    - _Requirements: 5.6_

- [ ] 18. Build React frontend - Doubt solver and study rooms
  - [ ] 18.1 Create doubt solver page
    - Build question input form with mode selection (simple/detailed/exam)
    - Implement voice input using Web Speech API
    - Display transcribed text before submission
    - Show AI-generated answer with formatting
    - Display question-answer history
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 18.1, 18.2, 18.4_

  - [ ]* 18.2 Write property test for voice recognition error handling
    - **Property 29: Voice Recognition Error Handling**
    - **Validates: Requirements 18.3**
    - Simulate voice recognition failures
    - Verify error messages and retry options are displayed

  - [ ] 18.3 Create study room creation and joining page
    - Build form to create new study room with room name
    - Display generated room ID for sharing
    - Build form to join existing room with room ID input
    - Navigate to chat interface after joining
    - _Requirements: 7.1, 7.2_

  - [ ] 18.4 Create study room chat interface
    - Initialize Socket.io client connection
    - Implement real-time message sending and receiving
    - Display active participants list
    - Show typing indicators
    - Implement note sharing functionality
    - Display shared notes accessible to all participants
    - Add leave room button
    - _Requirements: 7.3, 7.4, 7.5, 7.6, 7.7, 19.1, 19.4, 19.5_

  - [ ] 18.5 Implement WebSocket reconnection logic
    - Detect connection drops
    - Attempt automatic reconnection with exponential backoff
    - Display connection status indicator
    - Notify user after multiple failed reconnection attempts
    - _Requirements: 19.3_

- [ ] 19. Build React frontend - Analytics and study planner
  - [ ] 19.1 Create analytics dashboard page
    - Fetch analytics data from backend
    - Display study hours chart using Chart.js or Recharts
    - Display quiz performance trends graph
    - Show upload count and weak subjects
    - Display study streak with current and longest streak
    - Implement date range filtering
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6_

  - [ ] 19.2 Create study planner page
    - Build form to input syllabus topics, exam dates, weak subjects
    - Submit study plan generation request
    - Display generated timetable in calendar or timeline format
    - Implement study plan modification form
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

  - [ ] 19.3 Create PYQ analysis page
    - Build form to upload previous year papers
    - Display topic frequency visualization
    - Show predicted important units
    - Display expected questions
    - Add PDF export button for analysis report
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6_

  - [ ] 19.4 Create revision mode page
    - Build form to select revision type (one-shot, rapid, formulas)
    - Display generated revision material
    - Add PDF export button for revision sheets
    - _Requirements: 11.1, 11.2, 11.3, 11.4_

- [ ] 20. Build React frontend - Gamification and theme
  - [ ] 20.1 Create leaderboard page
    - Fetch leaderboard data from backend
    - Display top users ranked by study hours
    - Display top users ranked by quiz scores
    - Implement toggle between ranking metrics
    - Update rankings in real-time
    - _Requirements: 16.3, 16.4_

  - [ ] 20.2 Create user profile page
    - Display user information (name, email, profile picture)
    - Show earned achievement badges
    - Display study streak statistics
    - Implement profile editing (name, profile picture)
    - _Requirements: 16.2, 16.5_

  - [ ] 20.3 Implement theme toggle
    - Create theme context with light/dark mode state
    - Build theme toggle button in navigation
    - Apply theme classes to all components
    - Persist theme preference to backend
    - Restore theme preference on login
    - Ensure WCAG contrast ratios in both modes
    - _Requirements: 14.1, 14.2, 14.5_

  - [ ]* 20.4 Write property test for theme preference persistence
    - **Property 22: Theme Preference Persistence**
    - **Validates: Requirements 14.2**
    - Generate random theme selections (light/dark)
    - Verify preferences are persisted and restored across sessions

  - [ ] 20.5 Implement glassmorphism effects and animations
    - Apply glassmorphism CSS to cards and panels
    - Add Framer Motion animations for page transitions
    - Animate UI elements (buttons, modals, notifications)
    - _Requirements: 14.3, 14.4_

- [ ] 21. Build React frontend - Notifications and homepage
  - [ ] 21.1 Create notification system
    - Build notification dropdown component
    - Fetch notifications from backend
    - Display unread notification count badge
    - Mark notifications as read on click
    - Navigate to relevant content on notification click
    - _Requirements: 15.1, 15.2, 15.3, 15.4, 15.5_

  - [ ] 21.2 Create homepage for unauthenticated users
    - Build hero section with tagline and CTA button
    - Display feature cards (AI summaries, quizzes, collaboration)
    - Add testimonials section
    - Display pricing information if applicable
    - Add signup call-to-action throughout page
    - Ensure responsive design for all device sizes
    - _Requirements: 20.1, 20.2, 20.3, 20.4, 20.5, 20.6_

  - [ ] 21.3 Create sidebar navigation
    - Build responsive sidebar with links to all features
    - Display user profile summary in sidebar
    - Implement mobile hamburger menu
    - Highlight active route
    - _Requirements: 13.6_

  - [ ] 21.4 Implement responsive design
    - Ensure all pages render correctly on mobile, tablet, and desktop
    - Test breakpoints and adjust layouts
    - Optimize touch interactions for mobile devices
    - _Requirements: 13.7_

- [ ] 22. Checkpoint - Verify frontend integration
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 23. Integration testing and bug fixes
  - [ ]* 23.1 Write integration tests for authentication flow
    - Test complete registration flow (API → Database)
    - Test login flow with JWT generation
    - Test protected route access with valid/invalid tokens

  - [ ]* 23.2 Write integration tests for file upload and AI processing
    - Test file upload → PDF parsing → AI summarization → Database storage
    - Test quiz generation → Completion → Analytics update

  - [ ]* 23.3 Write integration tests for study room collaboration
    - Test room creation → User joining → Message sending → Broadcasting
    - Test note sharing in rooms

  - [ ]* 23.4 Write integration tests for analytics tracking
    - Test study session recording
    - Test quiz completion and score tracking
    - Test streak calculation

  - [ ] 23.5 Perform end-to-end testing
    - Test complete user workflows from UI to database
    - Test multi-user collaboration scenarios
    - Identify and fix bugs discovered during testing

- [ ] 24. Performance optimization and deployment preparation
  - [ ] 24.1 Optimize database queries
    - Add indexes to frequently queried columns
    - Optimize JOIN queries
    - Profile slow queries and refactor

  - [ ] 24.2 Implement caching strategies
    - Cache frequently accessed data (user profiles, analytics)
    - Implement Redis for session storage if needed

  - [ ] 24.3 Optimize frontend performance
    - Implement code splitting and lazy loading
    - Optimize bundle size
    - Compress images and assets

  - [ ] 24.4 Prepare deployment configuration
    - Set up production environment variables
    - Configure production database
    - Set up logging and monitoring
    - Configure HTTPS and security headers

- [ ] 25. Final checkpoint - Complete system verification
  - Ensure all tests pass, ask the user if questions arise.


## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP delivery
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation and user feedback opportunities
- Property tests validate universal correctness properties from the design document
- Unit tests validate specific examples and edge cases
- Integration tests verify component interactions
- The implementation uses JavaScript/Node.js for backend and React for frontend
- All AI features use the Groq API with llama-3.3-70b-versatile model
- Database uses MySQL with InnoDB engine and connection pooling
- Real-time features use Socket.io for WebSocket communication
- Authentication uses JWT tokens with bcrypt password hashing
- File uploads are validated and stored with metadata tracking
- Analytics track study hours, quiz performance, streaks, and weak subjects
- Gamification includes achievement badges and leaderboards
- Theme support includes light/dark modes with glassmorphism effects
- Security measures include input validation, SQL injection prevention, XSS protection, and rate limiting

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["2.1", "4.1", "5.1"] },
    { "id": 1, "tasks": ["2.2", "2.3", "4.2", "4.3", "5.2"] },
    { "id": 2, "tasks": ["2.4", "2.5", "4.4", "4.5", "5.3", "5.4"] },
    { "id": 3, "tasks": ["2.6", "2.7", "2.8", "5.5", "5.6", "5.7", "5.8"] },
    { "id": 4, "tasks": ["7.1", "7.2", "8.1", "14.1"] },
    { "id": 5, "tasks": ["7.3", "7.4", "7.5", "7.6", "8.2", "8.3", "8.4", "8.5", "14.2", "14.3", "14.4"] },
    { "id": 6, "tasks": ["7.7", "7.8", "7.9", "7.10", "8.6", "8.7", "8.8", "8.9", "14.5"] },
    { "id": 7, "tasks": ["9.1", "9.2", "9.3", "9.4", "10.1", "10.2", "12.1"] },
    { "id": 8, "tasks": ["10.3", "10.4", "12.2", "12.3", "12.4", "12.5"] },
    { "id": 9, "tasks": ["13.1", "13.2", "13.3", "13.4", "13.5"] },
    { "id": 10, "tasks": ["15.1", "15.2", "15.3", "15.4", "15.5"] },
    { "id": 11, "tasks": ["16.1", "16.2", "16.3"] },
    { "id": 12, "tasks": ["17.1", "17.2", "17.3", "17.4"] },
    { "id": 13, "tasks": ["18.1", "18.2", "18.3", "18.4", "18.5"] },
    { "id": 14, "tasks": ["19.1", "19.2", "19.3", "19.4"] },
    { "id": 15, "tasks": ["20.1", "20.2", "20.3", "20.4", "20.5"] },
    { "id": 16, "tasks": ["21.1", "21.2", "21.3", "21.4"] },
    { "id": 17, "tasks": ["23.1", "23.2", "23.3", "23.4", "23.5"] },
    { "id": 18, "tasks": ["24.1", "24.2", "24.3", "24.4"] }
  ]
}
```
