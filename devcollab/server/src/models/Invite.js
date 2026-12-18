import mongoose from 'mongoose';
import { ROLE_LIST } from '../utils/constants.js';

// Only a SHA-256 hash of the token is stored; the raw token exists only in the invite link.
const inviteSchema = new mongoose.Schema(
  {
    workspace: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true },
    email: { type: String, lowercase: true, trim: true, default: null }, // null = open link invite
    role: { type: String, enum: ROLE_LIST, required: true },
    tokenHash: { type: String, required: true, unique: true },
    invitedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['pending', 'accepted', 'revoked'], default: 'pending' },
    acceptedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);

inviteSchema.index({ workspace: 1, status: 1 });

inviteSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.tokenHash;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('Invite', inviteSchema);
