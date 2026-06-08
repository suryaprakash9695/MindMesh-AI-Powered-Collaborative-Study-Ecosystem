const { promisePool } = require('../config/database');
const groqService = require('../utils/groqService');

// Solve doubt
exports.solveDoubt = async (req, res) => {
  try {
    const userId = req.user.id;
    const { question, mode = 'simple' } = req.body;

    // Generate answer using AI
    const answer = await groqService.solveDoubt(question, mode);

    // Store in doubt history
    await promisePool.query(
      'INSERT INTO doubt_history (user_id, question, answer, mode) VALUES (?, ?, ?, ?)',
      [userId, question, answer, mode]
    );

    res.json({
      success: true,
      question,
      answer,
      mode
    });
  } catch (error) {
    console.error('Solve doubt error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error solving doubt'
    });
  }
};

// Get doubt history
exports.getDoubtHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const { limit = 100, offset = 0 } = req.query;

    const [doubts] = await promisePool.query(
      'SELECT id, question, answer, mode, created_at FROM doubt_history WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?',
      [userId, parseInt(limit), parseInt(offset)]
    );

    res.json({
      success: true,
      doubts
    });
  } catch (error) {
    console.error('Get doubt history error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching doubt history'
    });
  }
};

// Delete doubt from history
exports.deleteDoubt = async (req, res) => {
  try {
    const userId = req.user.id;
    const { doubtId } = req.params;

    const [result] = await promisePool.query(
      'DELETE FROM doubt_history WHERE id = ? AND user_id = ?',
      [doubtId, userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Doubt not found'
      });
    }

    res.json({
      success: true,
      message: 'Doubt deleted from history'
    });
  } catch (error) {
    console.error('Delete doubt error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error deleting doubt'
    });
  }
};

module.exports = exports;
