const express = require('express');
const User = require('../models/User');
const Challenge = require('../models/Challenge');
const { protect, restrictTo } = require('../middleware/auth');

const router = express.Router();

// GET /api/leaderboard?scope=class|school&limit=20
router.get('/', protect, async (req, res) => {
  try {
    const { scope = 'class', limit = 20 } = req.query;
    const filter = { role: 'student', isActive: true };
    if (scope === 'class' && req.user.classId) filter.classId = req.user.classId;

    const users = await User.find(filter)
      .select('name ecoPoints level badges school')
      .sort({ ecoPoints: -1 })
      .limit(Number(limit));

    const board = users.map((u, i) => ({
      rank: i + 1,
      name: u.name,
      ecoPoints: u.ecoPoints,
      level: u.level,
      badgeCount: u.badges.length,
      isCurrentUser: u._id.equals(req.user._id),
    }));

    // Find current user's rank if not in top N
    const myRank = board.find(b => b.isCurrentUser)?.rank;
    let myPosition = null;
    if (!myRank) {
      const above = await User.countDocuments({ ...filter, ecoPoints: { $gt: req.user.ecoPoints } });
      myPosition = { rank: above + 1, ecoPoints: req.user.ecoPoints, level: req.user.level };
    }

    res.json({ leaderboard: board, myPosition });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
