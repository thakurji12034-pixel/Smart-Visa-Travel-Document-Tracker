import mongoose from 'mongoose';

const supportTicketSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    subject: { type: String, required: true, trim: true, maxlength: 160 },
    category: {
      type: String,
      enum: ['Reminder Issue', 'Destination Rule Question', 'Document Encryption', 'Account Access', 'Other'],
      default: 'Other',
    },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    status: { type: String, enum: ['open', 'in_progress', 'resolved'], default: 'open', index: true },
    adminReply: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('SupportTicket', supportTicketSchema);
