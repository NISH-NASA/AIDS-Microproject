const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  imageUrl: String,                   // S3 URL of submitted photo
  selfReported: { type: Boolean, default: false },
  cnnValidationStatus: {
    type: String,
    enum: ['pending', 'validated', 'rejected', 'skipped'],
    default: 'pending',
  },
  cnnConfidence: Number,              // 0–1 confidence from ML service
  cnnLabel: String,                   // Detected label from CNN
  ecoPointsAwarded: { type: Number, default: 0 },
  teacherVerified: { type: Boolean, default: false },
  submittedAt: { type: Date, default: Date.now },
  validatedAt: Date,
  impactMetrics: {                    // Quantified real-world impact
    treesPlanted: { type: Number, default: 0 },
    wasteCollectedKg: { type: Number, default: 0 },
    plasticReductionDays: { type: Number, default: 0 },
  },
});

const challengeSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,
  icon: String,
  category: {
    type: String,
    enum: ['planting', 'clean_up', 'plastic_reduction', 'energy_saving', 'water_conservation', 'custom'],
    required: true,
  },
  ecoPointsReward: { type: Number, default: 30 },
  requiresPhoto: { type: Boolean, default: true },
  cnnValidationEnabled: { type: Boolean, default: true },
  cnnExpectedLabel: String,           // Label CNN should detect (e.g. "plant", "trash_bag")
  durationDays: { type: Number, default: 7 },
  assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  assignedTo: [{
    type: String,
    enum: ['class', 'school', 'individual'],
  }],
  classId: { type: mongoose.Schema.Types.ObjectId, ref: 'Class' },
  deadline: Date,
  submissions: [submissionSchema],
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

// Get all validated submissions for impact reporting
challengeSchema.methods.getImpactSummary = function () {
  const validated = this.submissions.filter(s => s.cnnValidationStatus === 'validated');
  return {
    totalSubmissions: this.submissions.length,
    validatedSubmissions: validated.length,
    treesPlanted: validated.reduce((sum, s) => sum + (s.impactMetrics.treesPlanted || 0), 0),
    wasteCollectedKg: validated.reduce((sum, s) => sum + (s.impactMetrics.wasteCollectedKg || 0), 0),
    plasticReductionDays: validated.reduce((sum, s) => sum + (s.impactMetrics.plasticReductionDays || 0), 0),
  };
};

module.exports = mongoose.model('Challenge', challengeSchema);
