const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please add a name']
  },
  email: {
    type: String,
    required: [true, 'Please add an email'],
    unique: true,
    match: [
      /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
      'Please add a valid email'
    ],
    index: true
  },
  password: {
    type: String,
    required: function() {
      return this.authProvider !== 'google';
    },
    minlength: 8,
    select: false
  },
  authProvider: {
    type: String,
    enum: ['local', 'google'],
    default: 'local'
  },
  firebaseUid: {
    type: String,
    sparse: true,
    index: true
  },
  role: {
    type: String,
    enum: ['student', 'teacher', 'admin'],
    default: 'student'
  },
  teacherApplication: {
    status: {
      type: String,
      enum: ['none', 'pending', 'approved', 'rejected'],
      default: 'none',
      index: true
    },
    subjects: {
      type: [String],
      default: []
    },
    qualification: {
      type: String,
      trim: true,
      default: ''
    },
    experience: {
      type: String,
      trim: true,
      default: ''
    },
    phone: {
      type: String,
      trim: true,
      default: ''
    },
    bio: {
      type: String,
      trim: true,
      default: ''
    },
    reason: {
      type: String,
      trim: true,
      default: ''
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: ''
    },
    submittedAt: Date,
    reviewedAt: Date,
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  profileImage: {
    type: String,
    default: 'https://res.cloudinary.com/mock-cloud/image/upload/v1/default-avatar.png'
  },
  testsAttempted: {
    type: Number,
    default: 0
  },
  scores: [
    {
      testId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Test'
      },
      score: Number,
      maxScore: Number,
      accuracy: Number,
      date: {
        type: Date,
        default: Date.now
      }
    }
  ],
  accuracy: {
    type: Number,
    default: 0
  },
  weakTopics: [
    {
      topic: String,
      subject: String,
      errorCount: {
        type: Number,
        default: 0
      }
    }
  ],
  subscriptionPlan: {
    planType: {
      type: String,
      enum: ['free', 'premium'],
      default: 'free'
    },
    expiresAt: {
      type: Date,
      default: null
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'expired'],
      default: 'inactive'
    }
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  // OTP fields (account verification & password reset)
  // Stored as SHA-256 hash, never plaintext.
  otpHash: { type: String, select: false },
  otpExpires: { type: Date, select: false },
  otpAttempts: { type: Number, default: 0, select: false },
  lastOtpSent: { type: Date, select: false },
  otpPurpose: {
    type: String,
    enum: ['verify', 'reset'],
    select: false
  },
  bookmarks: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Question'
    }
  ]
}, {
  timestamps: true
});

// Encrypt password using bcryptjs
UserSchema.pre('save', async function(next) {
  if (!this.isModified('password')) {
    return next();
  }
  if (!this.password) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  return next();
});

// Match user entered password to hashed password in database
UserSchema.methods.matchPassword = async function(enteredPassword) {
  if (!this.password) {
    return false;
  }
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', UserSchema);
