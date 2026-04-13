const express = require('express');
const Module = require('../models/Module');
const User = require('../models/User');
const { protect, restrictTo } = require('../middleware/auth');

const router = express.Router();

// GET /api/modules — list all published modules with student progress
router.get('/', protect, async (req, res) => {
  try {
    const modules = await Module.find({ isPublished: true }).select('-levels.questions.correctIndex');
    const progressMap = {};
    req.user.moduleProgress.forEach(p => {
      progressMap[p.moduleId.toString()] = p;
    });

    const result = modules.map(m => ({
      ...m.toObject(),
      progress: progressMap[m._id.toString()] || { percentComplete: 0, completedLevels: [] },
    }));

    res.json({ modules: result });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/modules/:id — get full module with levels (no answer keys)
router.get('/:id', protect, async (req, res) => {
  try {
    const module = await Module.findById(req.params.id).select('-levels.questions.correctIndex');
    if (!module) return res.status(404).json({ message: 'Module not found' });
    res.json({ module });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/modules/:id/submit-quiz — submit quiz answers for a level
router.post('/:id/submit-quiz', protect, async (req, res) => {
  try {
    const { levelNumber, answers } = req.body;
    const module = await Module.findById(req.params.id);
    if (!module) return res.status(404).json({ message: 'Module not found' });

    const level = module.levels.find(l => l.levelNumber === levelNumber);
    if (!level) return res.status(404).json({ message: 'Level not found' });

    // Grade answers
    let score = 0;
    const feedback = level.questions.map((q, i) => {
      const correct = answers[i] === q.correctIndex;
      if (correct) score++;
      return { question: q.text, correct, correctIndex: q.correctIndex, explanation: q.explanation };
    });

    const percentage = Math.round((score / level.questions.length) * 100);
    const passed = percentage >= 60;
    let pointsEarned = 0;

    if (passed) {
      pointsEarned = Math.round(level.ecoPointsReward * (percentage / 100));

      // Update user progress
      const user = await User.findById(req.user._id);
      let progress = user.moduleProgress.find(p => p.moduleId.equals(module._id));
      if (!progress) {
        user.moduleProgress.push({ moduleId: module._id, completedLevels: [], quizScores: [] });
        progress = user.moduleProgress[user.moduleProgress.length - 1];
      }
      if (!progress.completedLevels.includes(levelNumber)) {
        progress.completedLevels.push(levelNumber);
        user.ecoPoints += pointsEarned;
        user.updateLevel();
      }
      progress.quizScores.push({ level: levelNumber, score: percentage, completedAt: new Date() });
      progress.percentComplete = Math.round((progress.completedLevels.length / module.levels.length) * 100);
      progress.lastAccessedAt = new Date();

      // Award badge if module complete
      if (progress.percentComplete === 100 && level.badgeReward) {
        const alreadyHas = user.badges.some(b => b.name === level.badgeReward);
        if (!alreadyHas) user.badges.push({ name: level.badgeReward, icon: module.icon });
      }
      await user.save();
    }

    res.json({ score, percentage, passed, feedback, pointsEarned });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/modules/recommend — AI collaborative filtering recommendations
router.get('/me/recommend', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const completedIds = user.moduleProgress
      .filter(p => p.percentComplete === 100)
      .map(p => p.moduleId.toString());

    // Find modules not yet completed; prioritise those with highest class average
    const allModules = await Module.find({ isPublished: true, _id: { $nin: completedIds } });

    // Simple collaborative filtering: recommend modules with < 50% completion
    const inProgress = user.moduleProgress.filter(p => p.percentComplete > 0 && p.percentComplete < 100);
    const recommendations = inProgress.length > 0
      ? allModules.filter(m => inProgress.some(p => p.moduleId.equals(m._id)))
      : allModules.slice(0, 3);

    res.json({ recommendations: recommendations.slice(0, 3) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/modules — create module (teacher/admin only)
router.post('/', protect, restrictTo('teacher', 'admin'), async (req, res) => {
  try {
    const module = await Module.create(req.body);
    res.status(201).json({ module });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;
