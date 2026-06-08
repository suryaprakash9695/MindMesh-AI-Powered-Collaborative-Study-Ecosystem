const { promisePool } = require('../config/database');
const groqService = require('../utils/groqService');

// Generate quiz from note
exports.generateQuiz = async (req, res) => {
  try {
    const userId = req.user.id;
    const { noteId, difficulty = 'medium', questionCount = 10, quizType = 'mcq' } = req.body;

    // Get note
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

    // Generate quiz using AI
    const quizContent = await groqService.generateQuiz(
      note.extracted_text,
      difficulty,
      questionCount,
      quizType
    );

    // Store quiz
    const [result] = await promisePool.query(
      'INSERT INTO quizzes (user_id, note_id, title, quiz_data, difficulty, quiz_type, total_questions) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [userId, noteId, `Quiz: ${note.title}`, JSON.stringify({ content: quizContent }), difficulty, quizType, questionCount]
    );

    res.status(201).json({
      success: true,
      message: 'Quiz generated successfully',
      quiz: {
        id: result.insertId,
        title: `Quiz: ${note.title}`,
        difficulty,
        quizType,
        totalQuestions: questionCount,
        content: quizContent
      }
    });
  } catch (error) {
    console.error('Generate quiz error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error generating quiz'
    });
  }
};

// Submit quiz answers and calculate score
exports.submitQuiz = async (req, res) => {
  try {
    const userId = req.user.id;
    const { quizId } = req.params;
    const { answers, score, maxScore } = req.body;

    // Verify quiz belongs to user
    const [quizzes] = await promisePool.query(
      'SELECT id FROM quizzes WHERE id = ? AND user_id = ?',
      [quizId, userId]
    );

    if (quizzes.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    // Update quiz with score
    await promisePool.query(
      'UPDATE quizzes SET score = ?, max_score = ?, completed = TRUE, completed_at = NOW() WHERE id = ?',
      [score, maxScore, quizId]
    );

    // Update analytics
    await updateQuizAnalytics(userId, score, maxScore);

    // Check for achievements
    await checkQuizAchievements(userId);

    res.json({
      success: true,
      message: 'Quiz submitted successfully',
      score,
      maxScore,
      percentage: ((score / maxScore) * 100).toFixed(2)
    });
  } catch (error) {
    console.error('Submit quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error submitting quiz'
    });
  }
};

// Get user's quizzes
exports.getUserQuizzes = async (req, res) => {
  try {
    const userId = req.user.id;
    const { limit = 10, offset = 0 } = req.query;

    const [quizzes] = await promisePool.query(
      'SELECT id, title, difficulty, quiz_type, total_questions, score, max_score, completed, created_at, completed_at FROM quizzes WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?',
      [userId, parseInt(limit), parseInt(offset)]
    );

    const [countResult] = await promisePool.query(
      'SELECT COUNT(*) as total FROM quizzes WHERE user_id = ?',
      [userId]
    );

    res.json({
      success: true,
      quizzes,
      total: countResult[0].total
    });
  } catch (error) {
    console.error('Get user quizzes error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching quizzes'
    });
  }
};

// Get single quiz
exports.getQuiz = async (req, res) => {
  try {
    const userId = req.user.id;
    const { quizId } = req.params;

    const [quizzes] = await promisePool.query(
      'SELECT * FROM quizzes WHERE id = ? AND user_id = ?',
      [quizId, userId]
    );

    if (quizzes.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    res.json({
      success: true,
      quiz: quizzes[0]
    });
  } catch (error) {
    console.error('Get quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching quiz'
    });
  }
};

// Delete quiz
exports.deleteQuiz = async (req, res) => {
  try {
    const userId = req.user.id;
    const { quizId } = req.params;

    const [result] = await promisePool.query(
      'DELETE FROM quizzes WHERE id = ? AND user_id = ?',
      [quizId, userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    res.json({
      success: true,
      message: 'Quiz deleted successfully'
    });
  } catch (error) {
    console.error('Delete quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error deleting quiz'
    });
  }
};

// Helper function to update quiz analytics
async function updateQuizAnalytics(userId, score, maxScore) {
  try {
    const today = new Date().toISOString().split('T')[0];
    const passed = (score / maxScore) >= 0.6 ? 1 : 0;

    const [existing] = await promisePool.query(
      'SELECT id, quizzes_taken, quizzes_passed, average_score FROM analytics WHERE user_id = ? AND date = ?',
      [userId, today]
    );

    if (existing.length === 0) {
      await promisePool.query(
        'INSERT INTO analytics (user_id, date, quizzes_taken, quizzes_passed, average_score) VALUES (?, ?, 1, ?, ?)',
        [userId, today, passed, (score / maxScore) * 100]
      );
    } else {
      const newTotal = existing[0].quizzes_taken + 1;
      const newPassed = existing[0].quizzes_passed + passed;
      const newAverage = ((existing[0].average_score * existing[0].quizzes_taken) + ((score / maxScore) * 100)) / newTotal;

      await promisePool.query(
        'UPDATE analytics SET quizzes_taken = ?, quizzes_passed = ?, average_score = ? WHERE user_id = ? AND date = ?',
        [newTotal, newPassed, newAverage, userId, today]
      );
    }
  } catch (error) {
    console.error('Update quiz analytics error:', error);
  }
}

// Helper function to check quiz achievements
async function checkQuizAchievements(userId) {
  try {
    const [quizzes] = await promisePool.query(
      'SELECT COUNT(*) as total FROM quizzes WHERE user_id = ? AND completed = TRUE',
      [userId]
    );

    const total = quizzes[0].total;

    if (total === 1 || total === 10 || total === 50 || total === 100) {
      await promisePool.query(
        'INSERT INTO achievements (user_id, achievement_type, achievement_name, description) VALUES (?, ?, ?, ?)',
        [userId, 'quiz', `${total} Quizzes Completed`, `Completed ${total} quizzes!`]
      );
    }
  } catch (error) {
    console.error('Check quiz achievements error:', error);
  }
}

module.exports = exports;
