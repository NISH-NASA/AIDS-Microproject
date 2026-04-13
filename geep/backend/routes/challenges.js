const express = require('express');
const axios = require('axios');
const multer = require('multer');
const AWS = require('aws-sdk');
const Challenge = require('../models/Challenge');
const User = require('../models/User');
const { protect, restrictTo } = require('../middleware/auth');

const router = express.Router();

// Multer: store in memory before uploading to S3
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

// S3 client
const s3 = new AWS.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY,
  secretAccessKey: process.env.AWS_SECRET_KEY,
  region: process.env.AWS_REGION || 'ap-south-1',
});

async function uploadToS3(buffer, filename, mimetype) {
  const params = {
    Bucket: process.env.S3_BUCKET,
    Key: `eco-tasks/${Date.now()}-${filename}`,
    Body: buffer,
    ContentType: mimetype,
    ACL: 'public-read',
  };
  const result = await s3.upload(params).promise();
  return result.Location;
}

// GET /api/challenges — list active challenges for student
router.get('/', protect, async (req, res) => {
  try {
    const challenges = await Challenge.find({ isActive: true })
      .populate('assignedBy', 'name')
      .lean();

    const result = challenges.map(c => {
      const mySubmission = c.submissions.find(s => s.studentId.toString() === req.user._id.toString());
      return { ...c, mySubmission: mySubmission || null, submissions: undefined };
    });

    res.json({ challenges: result });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/challenges/:id/submit — submit photo evidence
router.post('/:id/submit', protect, upload.single('photo'), async (req, res) => {
  try {
    const challenge = await Challenge.findById(req.params.id);
    if (!challenge || !challenge.isActive)
      return res.status(404).json({ message: 'Challenge not found or inactive' });

    const alreadySubmitted = challenge.submissions.some(
      s => s.studentId.toString() === req.user._id.toString() && s.cnnValidationStatus === 'validated'
    );
    if (alreadySubmitted) return res.status(400).json({ message: 'Already completed this challenge' });

    let imageUrl = null;
    let cnnResult = { status: 'skipped', confidence: null, label: null };

    // Upload image to S3 if provided
    if (req.file) {
      imageUrl = await uploadToS3(req.file.buffer, req.file.originalname, req.file.mimetype);

      // Call CNN ML service for validation
      if (challenge.cnnValidationEnabled) {
        try {
          const mlResponse = await axios.post(
            `${process.env.ML_SERVICE_URL || 'http://localhost:8000'}/validate`,
            { image_url: imageUrl, expected_label: challenge.cnnExpectedLabel },
            { timeout: 15000 }
          );
          cnnResult = {
            status: mlResponse.data.valid ? 'validated' : 'rejected',
            confidence: mlResponse.data.confidence,
            label: mlResponse.data.detected_label,
          };
        } catch (mlErr) {
          console.error('ML service error:', mlErr.message);
          cnnResult.status = 'pending'; // Fall back to manual review
        }
      }
    } else {
      cnnResult.status = 'skipped'; // Self-reported challenge
    }

    const pointsEarned = cnnResult.status === 'validated' || cnnResult.status === 'skipped'
      ? challenge.ecoPointsReward : 0;

    // Build submission
    const submission = {
      studentId: req.user._id,
      imageUrl,
      selfReported: !req.file,
      cnnValidationStatus: cnnResult.status,
      cnnConfidence: cnnResult.confidence,
      cnnLabel: cnnResult.label,
      ecoPointsAwarded: pointsEarned,
      submittedAt: new Date(),
      validatedAt: cnnResult.status === 'validated' ? new Date() : null,
      impactMetrics: {
        treesPlanted: challenge.category === 'planting' ? 1 : 0,
        wasteCollectedKg: challenge.category === 'clean_up' ? parseFloat(req.body.wasteKg || 0) : 0,
        plasticReductionDays: challenge.category === 'plastic_reduction' ? parseInt(req.body.days || 1) : 0,
      },
    };

    challenge.submissions.push(submission);
    await challenge.save();

    // Credit eco points to student
    if (pointsEarned > 0) {
      const user = await User.findById(req.user._id);
      user.ecoPoints += pointsEarned;
      user.updateLevel();
      await user.save();
    }

    res.json({ submission, pointsEarned, cnnResult });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/challenges/:id/impact — community impact report
router.get('/:id/impact', protect, async (req, res) => {
  try {
    const challenge = await Challenge.findById(req.params.id);
    if (!challenge) return res.status(404).json({ message: 'Not found' });
    res.json({ impact: challenge.getImpactSummary() });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/challenges — create challenge (teacher/admin)
router.post('/', protect, restrictTo('teacher', 'admin'), async (req, res) => {
  try {
    const challenge = await Challenge.create({ ...req.body, assignedBy: req.user._id });
    res.status(201).json({ challenge });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PATCH /api/challenges/:id/verify/:submissionId — teacher manual verify
router.patch('/:id/verify/:submissionId', protect, restrictTo('teacher', 'admin'), async (req, res) => {
  try {
    const challenge = await Challenge.findById(req.params.id);
    const sub = challenge.submissions.id(req.params.submissionId);
    if (!sub) return res.status(404).json({ message: 'Submission not found' });

    sub.cnnValidationStatus = 'validated';
    sub.teacherVerified = true;
    sub.validatedAt = new Date();
    if (sub.ecoPointsAwarded === 0) {
      sub.ecoPointsAwarded = challenge.ecoPointsReward;
      const student = await User.findById(sub.studentId);
      student.ecoPoints += challenge.ecoPointsReward;
      student.updateLevel();
      await student.save();
    }
    await challenge.save();
    res.json({ submission: sub });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
