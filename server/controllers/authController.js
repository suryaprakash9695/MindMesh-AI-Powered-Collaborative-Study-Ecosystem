const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { promisePool } = require('../config/database');

// Register new user
exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Check if user already exists
    const [existingUsers] = await promisePool.query(
      'SELECT id FROM users WHERE email = ?',
      [email]
    );

    if (existingUsers.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists'
      });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Insert user
    const [result] = await promisePool.query(
      'INSERT INTO users (name, email, password) VALUES (?, ?, ?)',
      [name, email, hashedPassword]
    );

    // Initialize study streak for new user
    await promisePool.query(
      'INSERT INTO study_streaks (user_id, current_streak, longest_streak) VALUES (?, 0, 0)',
      [result.insertId]
    );

    // Generate JWT token
    const token = jwt.sign(
      { id: result.insertId, email: email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE || '7d' }
    );

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      token,
      user: {
        id: result.insertId,
        name,
        email
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during registration'
    });
  }
};

// Login user
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user
    const [users] = await promisePool.query(
      'SELECT id, name, email, password, theme_preference FROM users WHERE email = ?',
      [email]
    );

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    const user = users[0];

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Update study streak
    await updateStudyStreak(user.id);

    // Generate JWT token
    const token = jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE || '7d' }
    );

    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        themePreference: user.theme_preference
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during login'
    });
  }
};

// Get user profile
exports.getProfile = async (req, res) => {
  try {
    const userId = req.user.id;

    const [users] = await promisePool.query(
      'SELECT id, name, email, profile_picture, theme_preference, created_at FROM users WHERE id = ?',
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Get study streak
    const [streaks] = await promisePool.query(
      'SELECT current_streak, longest_streak FROM study_streaks WHERE user_id = ?',
      [userId]
    );

    res.json({
      success: true,
      user: {
        ...users[0],
        streak: streaks[0] || { current_streak: 0, longest_streak: 0 }
      }
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching profile'
    });
  }
};

// Update user profile
exports.updateProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const { name, themePreference } = req.body;

    const updates = [];
    const values = [];

    if (name) {
      updates.push('name = ?');
      values.push(name);
    }

    if (themePreference && ['light', 'dark'].includes(themePreference)) {
      updates.push('theme_preference = ?');
      values.push(themePreference);
    }

    if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid fields to update'
      });
    }

    values.push(userId);

    await promisePool.query(
      `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
      values
    );

    res.json({
      success: true,
      message: 'Profile updated successfully'
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error updating profile'
    });
  }
};

// Helper function to update study streak
async function updateStudyStreak(userId) {
  try {
    const today = new Date().toISOString().split('T')[0];

    const [streaks] = await promisePool.query(
      'SELECT current_streak, longest_streak, last_activity_date FROM study_streaks WHERE user_id = ?',
      [userId]
    );

    if (streaks.length === 0) {
      // Create new streak record
      await promisePool.query(
        'INSERT INTO study_streaks (user_id, current_streak, longest_streak, last_activity_date) VALUES (?, 1, 1, ?)',
        [userId, today]
      );
      return;
    }

    const streak = streaks[0];
    const lastActivity = streak.last_activity_date ? new Date(streak.last_activity_date).toISOString().split('T')[0] : null;

    if (lastActivity === today) {
      // Already updated today
      return;
    }

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    let newStreak = 1;
    if (lastActivity === yesterdayStr) {
      // Consecutive day
      newStreak = streak.current_streak + 1;
    }

    const newLongest = Math.max(newStreak, streak.longest_streak);

    await promisePool.query(
      'UPDATE study_streaks SET current_streak = ?, longest_streak = ?, last_activity_date = ? WHERE user_id = ?',
      [newStreak, newLongest, today, userId]
    );

    // Check for achievements
    if (newStreak === 7 || newStreak === 30 || newStreak === 100) {
      await promisePool.query(
        'INSERT INTO achievements (user_id, achievement_type, achievement_name, description) VALUES (?, ?, ?, ?)',
        [userId, 'streak', `${newStreak}-Day Streak`, `Maintained a ${newStreak}-day study streak!`]
      );
    }
  } catch (error) {
    console.error('Update streak error:', error);
  }
}

module.exports = exports;
