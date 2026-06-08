const { promisePool } = require('../config/database');
const groqService = require('../utils/groqService');

// Generate flashcards from note
exports.generateFlashcards = async (req, res) => {
  try {
    const userId = req.user.id;
    const { noteId, count = 10 } = req.body;

    const [notes] = await promisePool.query(
      'SELECT id, title, extracted_text FROM notes WHERE id = ? AND user_id = ?',
      [noteId, userId]
    );

    if (notes.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Note not found'
      });
    }

    const note = notes[0];
    const flashcardsContent = await groqService.generateFlashcards(note.extracted_text, count);

    // Parse and store flashcards
    const flashcardLines = flashcardsContent.split('\n');
    const flashcards = [];
    let currentCard = {};

    for (const line of flashcardLines) {
      if (line.startsWith('Front:')) {
        if (currentCard.question && currentCard.answer) {
          flashcards.push(currentCard);
        }
        currentCard = { question: line.replace('Front:', '').trim() };
      } else if (line.startsWith('Back:')) {
        currentCard.answer = line.replace('Back:', '').trim();
      }
    }

    if (currentCard.question && currentCard.answer) {
      flashcards.push(currentCard);
    }

    // Insert flashcards
    const insertedIds = [];
    for (const card of flashcards) {
      const [result] = await promisePool.query(
        'INSERT INTO flashcards (user_id, note_id, question, answer, category) VALUES (?, ?, ?, ?, ?)',
        [userId, noteId, card.question, card.answer, note.title]
      );
      insertedIds.push(result.insertId);
    }

    res.status(201).json({
      success: true,
      message: `${flashcards.length} flashcards generated successfully`,
      flashcards: flashcards.map((card, index) => ({
        id: insertedIds[index],
        ...card
      }))
    });
  } catch (error) {
    console.error('Generate flashcards error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error generating flashcards'
    });
  }
};

// Get user's flashcards
exports.getUserFlashcards = async (req, res) => {
  try {
    const userId = req.user.id;
    const { noteId, limit = 50, offset = 0 } = req.query;

    let query = 'SELECT * FROM flashcards WHERE user_id = ?';
    const params = [userId];

    if (noteId) {
      query += ' AND note_id = ?';
      params.push(noteId);
    }

    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const [flashcards] = await promisePool.query(query, params);

    res.json({
      success: true,
      flashcards
    });
  } catch (error) {
    console.error('Get flashcards error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching flashcards'
    });
  }
};

// Create manual flashcard
exports.createFlashcard = async (req, res) => {
  try {
    const userId = req.user.id;
    const { question, answer, category, difficulty } = req.body;

    const [result] = await promisePool.query(
      'INSERT INTO flashcards (user_id, question, answer, category, difficulty) VALUES (?, ?, ?, ?, ?)',
      [userId, question, answer, category || null, difficulty || null]
    );

    res.status(201).json({
      success: true,
      message: 'Flashcard created successfully',
      flashcard: {
        id: result.insertId,
        question,
        answer,
        category,
        difficulty
      }
    });
  } catch (error) {
    console.error('Create flashcard error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error creating flashcard'
    });
  }
};

// Update flashcard review
exports.reviewFlashcard = async (req, res) => {
  try {
    const userId = req.user.id;
    const { flashcardId } = req.params;

    const [flashcards] = await promisePool.query(
      'SELECT id FROM flashcards WHERE id = ? AND user_id = ?',
      [flashcardId, userId]
    );

    if (flashcards.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Flashcard not found'
      });
    }

    await promisePool.query(
      'UPDATE flashcards SET times_reviewed = times_reviewed + 1, last_reviewed = NOW() WHERE id = ?',
      [flashcardId]
    );

    // Update analytics
    const today = new Date().toISOString().split('T')[0];
    await promisePool.query(
      'INSERT INTO analytics (user_id, date, flashcards_reviewed) VALUES (?, ?, 1) ON DUPLICATE KEY UPDATE flashcards_reviewed = flashcards_reviewed + 1',
      [userId, today]
    );

    res.json({
      success: true,
      message: 'Flashcard review recorded'
    });
  } catch (error) {
    console.error('Review flashcard error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error recording review'
    });
  }
};

// Delete flashcard
exports.deleteFlashcard = async (req, res) => {
  try {
    const userId = req.user.id;
    const { flashcardId } = req.params;

    const [result] = await promisePool.query(
      'DELETE FROM flashcards WHERE id = ? AND user_id = ?',
      [flashcardId, userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Flashcard not found'
      });
    }

    res.json({
      success: true,
      message: 'Flashcard deleted successfully'
    });
  } catch (error) {
    console.error('Delete flashcard error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error deleting flashcard'
    });
  }
};

module.exports = exports;
