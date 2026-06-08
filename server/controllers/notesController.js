const { promisePool } = require('../config/database');
const pdfParser = require('../utils/pdfParser');
const groqService = require('../utils/groqService');
const fs = require('fs').promises;
const path = require('path');

// Upload and process note
exports.uploadNote = async (req, res) => {
  try {
    const userId = req.user.id;
    const { title } = req.body;
    const file = req.file;

    if (!file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    // Extract text from PDF
    let extractedText = '';
    if (file.mimetype === 'application/pdf') {
      const pdfData = await pdfParser.extractText(file.path);
      extractedText = pdfParser.cleanText(pdfData.text);
    } else {
      // For text files
      extractedText = await fs.readFile(file.path, 'utf-8');
    }

    if (!extractedText || extractedText.length < 50) {
      return res.status(400).json({
        success: false,
        message: 'Could not extract sufficient text from the file'
      });
    }

    // Insert note into database
    const [result] = await promisePool.query(
      'INSERT INTO notes (user_id, title, file_path, file_type, file_size, extracted_text) VALUES (?, ?, ?, ?, ?, ?)',
      [userId, title, file.path, file.mimetype, file.size, extractedText]
    );

    // Update analytics
    await updateAnalytics(userId, 'notes_uploaded');

    res.status(201).json({
      success: true,
      message: 'Note uploaded successfully',
      note: {
        id: result.insertId,
        title,
        fileType: file.mimetype,
        fileSize: file.size,
        textLength: extractedText.length
      }
    });
  } catch (error) {
    console.error('Upload note error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error uploading note'
    });
  }
};

// Generate summary for a note
exports.generateSummary = async (req, res) => {
  try {
    const userId = req.user.id;
    const { noteId } = req.params;

    // Get note
    const [notes] = await promisePool.query(
      'SELECT id, extracted_text, summary FROM notes WHERE id = ? AND user_id = ?',
      [noteId, userId]
    );

    if (notes.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Note not found'
      });
    }

    const note = notes[0];

    // Check if summary already exists
    if (note.summary) {
      return res.json({
        success: true,
        summary: note.summary,
        cached: true
      });
    }

    // Generate summary using AI
    const summary = await groqService.generateSummary(note.extracted_text);

    // Update note with summary
    await promisePool.query(
      'UPDATE notes SET summary = ? WHERE id = ?',
      [summary, noteId]
    );

    res.json({
      success: true,
      summary,
      cached: false
    });
  } catch (error) {
    console.error('Generate summary error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error generating summary'
    });
  }
};

// Generate key points
exports.generateKeyPoints = async (req, res) => {
  try {
    const userId = req.user.id;
    const { noteId } = req.params;

    const [notes] = await promisePool.query(
      'SELECT id, extracted_text, key_points FROM notes WHERE id = ? AND user_id = ?',
      [noteId, userId]
    );

    if (notes.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Note not found'
      });
    }

    const note = notes[0];

    if (note.key_points) {
      return res.json({
        success: true,
        keyPoints: note.key_points,
        cached: true
      });
    }

    const keyPoints = await groqService.extractKeyPoints(note.extracted_text);

    await promisePool.query(
      'UPDATE notes SET key_points = ? WHERE id = ?',
      [keyPoints, noteId]
    );

    res.json({
      success: true,
      keyPoints,
      cached: false
    });
  } catch (error) {
    console.error('Generate key points error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error generating key points'
    });
  }
};

// Generate definitions
exports.generateDefinitions = async (req, res) => {
  try {
    const userId = req.user.id;
    const { noteId } = req.params;

    const [notes] = await promisePool.query(
      'SELECT id, extracted_text, definitions FROM notes WHERE id = ? AND user_id = ?',
      [noteId, userId]
    );

    if (notes.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Note not found'
      });
    }

    const note = notes[0];

    if (note.definitions) {
      return res.json({
        success: true,
        definitions: note.definitions,
        cached: true
      });
    }

    const definitions = await groqService.extractDefinitions(note.extracted_text);

    await promisePool.query(
      'UPDATE notes SET definitions = ? WHERE id = ?',
      [definitions, noteId]
    );

    res.json({
      success: true,
      definitions,
      cached: false
    });
  } catch (error) {
    console.error('Generate definitions error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error generating definitions'
    });
  }
};

// Generate questions
exports.generateQuestions = async (req, res) => {
  try {
    const userId = req.user.id;
    const { noteId } = req.params;

    const [notes] = await promisePool.query(
      'SELECT id, extracted_text, questions FROM notes WHERE id = ? AND user_id = ?',
      [noteId, userId]
    );

    if (notes.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Note not found'
      });
    }

    const note = notes[0];

    if (note.questions) {
      return res.json({
        success: true,
        questions: note.questions,
        cached: true
      });
    }

    const questions = await groqService.generateQuestions(note.extracted_text);

    await promisePool.query(
      'UPDATE notes SET questions = ? WHERE id = ?',
      [questions, noteId]
    );

    res.json({
      success: true,
      questions,
      cached: false
    });
  } catch (error) {
    console.error('Generate questions error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error generating questions'
    });
  }
};

// Get all notes for user
exports.getUserNotes = async (req, res) => {
  try {
    const userId = req.user.id;
    const { limit = 10, offset = 0 } = req.query;

    const [notes] = await promisePool.query(
      'SELECT id, title, file_type, file_size, created_at FROM notes WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?',
      [userId, parseInt(limit), parseInt(offset)]
    );

    const [countResult] = await promisePool.query(
      'SELECT COUNT(*) as total FROM notes WHERE user_id = ?',
      [userId]
    );

    res.json({
      success: true,
      notes,
      total: countResult[0].total
    });
  } catch (error) {
    console.error('Get user notes error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching notes'
    });
  }
};

// Get single note
exports.getNote = async (req, res) => {
  try {
    const userId = req.user.id;
    const { noteId } = req.params;

    const [notes] = await promisePool.query(
      'SELECT * FROM notes WHERE id = ? AND user_id = ?',
      [noteId, userId]
    );

    if (notes.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Note not found'
      });
    }

    res.json({
      success: true,
      note: notes[0]
    });
  } catch (error) {
    console.error('Get note error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching note'
    });
  }
};

// Delete note
exports.deleteNote = async (req, res) => {
  try {
    const userId = req.user.id;
    const { noteId } = req.params;

    const [notes] = await promisePool.query(
      'SELECT file_path FROM notes WHERE id = ? AND user_id = ?',
      [noteId, userId]
    );

    if (notes.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Note not found'
      });
    }

    // Delete file
    try {
      await fs.unlink(notes[0].file_path);
    } catch (err) {
      console.error('File deletion error:', err);
    }

    // Delete from database
    await promisePool.query(
      'DELETE FROM notes WHERE id = ?',
      [noteId]
    );

    res.json({
      success: true,
      message: 'Note deleted successfully'
    });
  } catch (error) {
    console.error('Delete note error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error deleting note'
    });
  }
};

// Helper function to update analytics
async function updateAnalytics(userId, field) {
  try {
    const today = new Date().toISOString().split('T')[0];

    const [existing] = await promisePool.query(
      'SELECT id FROM analytics WHERE user_id = ? AND date = ?',
      [userId, today]
    );

    if (existing.length === 0) {
      await promisePool.query(
        'INSERT INTO analytics (user_id, date, notes_uploaded) VALUES (?, ?, 1)',
        [userId, today]
      );
    } else {
      await promisePool.query(
        `UPDATE analytics SET ${field} = ${field} + 1 WHERE user_id = ? AND date = ?`,
        [userId, today]
      );
    }
  } catch (error) {
    console.error('Update analytics error:', error);
  }
}

module.exports = exports;
