const { body, validationResult } = require('express-validator');

// Validation error handler
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }
  next();
};

// Registration validation rules
const registerValidation = [
  body('name')
    .trim()
    .notEmpty().withMessage('Name is required')
    .isLength({ min: 2, max: 255 }).withMessage('Name must be between 2 and 255 characters'),
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number')
];

// Login validation rules
const loginValidation = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('password')
    .notEmpty().withMessage('Password is required')
];

// Note upload validation
const noteValidation = [
  body('title')
    .trim()
    .notEmpty().withMessage('Title is required')
    .isLength({ min: 1, max: 500 }).withMessage('Title must be between 1 and 500 characters')
];

// Quiz generation validation
const quizValidation = [
  body('noteId')
    .notEmpty().withMessage('Note ID is required')
    .isInt({ min: 1 }).withMessage('Invalid note ID'),
  body('difficulty')
    .optional()
    .isIn(['easy', 'medium', 'hard']).withMessage('Difficulty must be easy, medium, or hard'),
  body('questionCount')
    .optional()
    .isInt({ min: 5, max: 50 }).withMessage('Question count must be between 5 and 50')
];

// Doubt solver validation
const doubtValidation = [
  body('question')
    .trim()
    .notEmpty().withMessage('Question is required')
    .isLength({ min: 1, max: 1000 }).withMessage('Question must be between 1 and 1000 characters'),
  body('mode')
    .optional()
    .isIn(['simple', 'detailed', 'exam']).withMessage('Mode must be simple, detailed, or exam')
];

// Study room validation
const studyRoomValidation = [
  body('roomName')
    .trim()
    .notEmpty().withMessage('Room name is required')
    .isLength({ min: 3, max: 255 }).withMessage('Room name must be between 3 and 255 characters')
];

// Message validation
const messageValidation = [
  body('message')
    .trim()
    .notEmpty().withMessage('Message is required')
    .isLength({ min: 1, max: 2000 }).withMessage('Message must be between 1 and 2000 characters')
];

// Study plan validation
const studyPlanValidation = [
  body('subjects')
    .isArray({ min: 1, max: 50 }).withMessage('Subjects must be an array with 1 to 50 items'),
  body('examDate')
    .notEmpty().withMessage('Exam date is required')
    .isISO8601().withMessage('Invalid date format')
    .custom((value) => {
      const examDate = new Date(value);
      const today = new Date();
      const maxDate = new Date();
      maxDate.setDate(today.getDate() + 365);
      
      if (examDate < today) {
        throw new Error('Exam date cannot be in the past');
      }
      if (examDate > maxDate) {
        throw new Error('Exam date cannot be more than 365 days in the future');
      }
      return true;
    })
];

module.exports = {
  handleValidationErrors,
  registerValidation,
  loginValidation,
  noteValidation,
  quizValidation,
  doubtValidation,
  studyRoomValidation,
  messageValidation,
  studyPlanValidation
};
