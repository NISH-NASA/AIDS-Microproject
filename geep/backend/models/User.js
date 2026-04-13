const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const badgeSchema = new mongoose.Schema({
  name: String,
  description: String,
  icon: String,
  earnedAt: { type: Date, default: Date.now },
});

const moduleProgressSchema = new mongoose.Schema({
  moduleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Module' },
  completedLevels: [Number],
  quizScores: [{ level: Number, score: Number, completedAt: Date }],
  percentComplete: { type: Number, default: 0 },
  lastAccessedAt: Date,
});

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 6 },
  role: { type: String, enum: ['student', 'teacher', 'admin'], default: 'student' },
  school: { type: String, trim: true },
  grade: { type: String },
  language: { type: String, enum: ['en', 'hi', 'pa'], default: 'en' },
  ecoPoints: { type: Number, default: 0 },
  level: { type: Number, default: 1 },
  streak: { type: Number, default: 0 },
  lastLoginAt: Date,
  badges: [badgeSchema],
  moduleProgress: [moduleProgressSchema],
  classId: { type: mongoose.Schema.Types.ObjectId, ref: 'Class' },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

// Hash password before save
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Compare password
userSchema.methods.comparePassword = async function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

// Auto-level up based on eco points
userSchema.methods.updateLevel = function () {
  const thresholds = [0, 100, 250, 500, 800, 1200, 1800, 2500, 3500, 5000];
  for (let i = thresholds.length - 1; i >= 0; i--) {
    if (this.ecoPoints >= thresholds[i]) { this.level = i + 1; break; }
  }
};

// Remove password from JSON output
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
