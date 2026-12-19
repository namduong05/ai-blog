import mongoose from "mongoose";

const challengeSchema = new mongoose.Schema({
  hash: String,
  sentAt: Date,
  expiresAt: Date,
  attempts: Number,
}, { _id: false });

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
    },
    gender: String,
    birthDate: String,
    bio: String,
    policiesAcceptedAt: { type: Date, select: false },
    socialLinks: { type: Map, of: String },
    //role: 1-admin, 2-user
    role: {
      type: Number,
      default: 2,
    },
    verificationCode: {
      type: String,
    },
    forgotPasswordCode: {
      type: String,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    verifyChallenge: { type: challengeSchema, select: false },
    resetChallenge: { type: challengeSchema, select: false },
    sessionVersion: { type: Number, default: 0, select: false },
    aiReservation: {
      type: new mongoose.Schema({ id: String, day: String, expiresAt: Date }, { _id: false }),
      select: false,
    },
    coinBalance: { type: Number, default: 0, select: false },
    postQuota: { day: String, count: Number },
    reportQuota: { day: String, count: Number },
    abusiveReportCount: { type: Number, default: 0, select: false },
    confirmedViolations: { type: Number, default: 0, select: false },
    postingRestrictedUntil: { type: Date, select: false },
    accountLockedUntil: { type: Date, select: false },
    accountLockedPermanently: { type: Boolean, select: false },
    aiQuota: { day: String, count: Number },
    profilePic: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "File",
    },
  },

  { timestamps: true },
);

userSchema.index({ profilePic: 1 });
userSchema.index({ "aiReservation.expiresAt": 1 }, { sparse: true });

const User = mongoose.model("User", userSchema);

export default User;
