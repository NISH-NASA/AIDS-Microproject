const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  text: { type: String, required: true },
  options: [{ type: String }],
  correctIndex: { type: Number, required: true },
  explanation: String,
  points: { type: Number, default: 20 },
});

const levelSchema = new mongoose.Schema({
  levelNumber: { type: Number, required: true },
  title: String,
  content: { type: String },          // HTML/Markdown lesson content
  videoUrl: String,
  simulationConfig: mongoose.Schema.Types.Mixed,
  questions: [questionSchema],
  ecoPointsReward: { type: Number, default: 50 },
  badgeReward: String,
});

const moduleSchema = new mongoose.Schema({
  title: { type: String, required: true },
  slug: { type: String, unique: true },
  description: String,
  icon: String,
  category: {
    type: String,
    enum: ['climate_change', 'biodiversity', 'energy', 'waste_management', 'water'],
    required: true,
  },
  levels: [levelSchema],
  targetGrades: [String],             // e.g. ['6','7','8']
  languages: [{ type: String, enum: ['en', 'hi', 'pa'] }],
  isPublished: { type: Boolean, default: false },
  sdgAlignment: [Number],             // SDG goals this module supports
  prerequisiteModuleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Module' },
}, { timestamps: true });

// Auto-generate slug from title
moduleSchema.pre('save', function (next) {
  if (this.isModified('title')) {
    this.slug = this.title.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
  }
  next();
});

module.exports = mongoose.model('Module', moduleSchema);
