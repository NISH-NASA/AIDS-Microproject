const express = require('express');
const User = require('../models/User');
const Challenge = require('../models/Challenge');
const { protect, restrictTo } = require('../middleware/auth');

const router = express.Router();

// GET /api/dashboard/teacher — class-wide analytics
router.get('/teacher', protect, restrictTo('teacher', 'admin'), async (req, res) => {
  try {
    const students = await User.find({ role: 'student', classId: req.user.classId })
      .select('name ecoPoints level badges moduleProgress lastLoginAt streak');

    const totalStudents = students.length;
    const now = new Date();
    const weekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);
    const activeThisWeek = students.filter(s => s.lastLoginAt && s.lastLoginAt >= weekAgo).length;
    const avgEcoPoints = totalStudents > 0
      ? Math.round(students.reduce((s, u) => s + u.ecoPoints, 0) / totalStudents) : 0;

    // Module completion breakdown
    const moduleCompletionMap = {};
    students.forEach(s => {
      s.moduleProgress.forEach(p => {
        const id = p.moduleId.toString();
        if (!moduleCompletionMap[id]) moduleCompletionMap[id] = [];
        moduleCompletionMap[id].push(p.percentComplete);
      });
    });
    const moduleBreakdown = Object.entries(moduleCompletionMap).map(([id, pcts]) => ({
      moduleId: id,
      avgCompletion: Math.round(pcts.reduce((s, p) => s + p, 0) / pcts.length),
    }));

    // Challenge stats
    const challenges = await Challenge.find({ assignedBy: req.user._id }).select('title submissions');
    const totalSubmissions = challenges.reduce((s, c) => s + c.submissions.length, 0);
    const validatedSubmissions = challenges.reduce(
      (s, c) => s + c.submissions.filter(sub => sub.cnnValidationStatus === 'validated').length, 0
    );

    // Per-student summary
    const studentSummaries = students.map(s => ({
      id: s._id,
      name: s.name,
      ecoPoints: s.ecoPoints,
      level: s.level,
      badgeCount: s.badges.length,
      modulesCompleted: s.moduleProgress.filter(p => p.percentComplete === 100).length,
      streak: s.streak,
      lastSeen: s.lastLoginAt,
    })).sort((a, b) => b.ecoPoints - a.ecoPoints);

    res.json({
      summary: { totalStudents, activeThisWeek, avgEcoPoints, totalSubmissions, validatedSubmissions },
      moduleBreakdown,
      studentSummaries,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/dashboard/student — personal stats for student
router.get('/student', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate('moduleProgress.moduleId', 'title icon category');
    const challenges = await Challenge.find({ isActive: true });

    const completedChallenges = challenges.flatMap(c =>
      c.submissions.filter(s => s.studentId.equals(user._id) && s.cnnValidationStatus === 'validated')
    );

    const impactTotals = completedChallenges.reduce((acc, s) => ({
      treesPlanted: acc.treesPlanted + (s.impactMetrics?.treesPlanted || 0),
      wasteCollectedKg: acc.wasteCollectedKg + (s.impactMetrics?.wasteCollectedKg || 0),
      plasticReductionDays: acc.plasticReductionDays + (s.impactMetrics?.plasticReductionDays || 0),
    }), { treesPlanted: 0, wasteCollectedKg: 0, plasticReductionDays: 0 });

    res.json({
      ecoPoints: user.ecoPoints,
      level: user.level,
      streak: user.streak,
      badges: user.badges,
      moduleProgress: user.moduleProgress,
      impactTotals,
      challengesCompleted: completedChallenges.length,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
