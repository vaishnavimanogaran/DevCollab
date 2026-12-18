import mongoose from 'mongoose';

const subtaskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    isCompleted: { type: Boolean, default: false },
  },
  { timestamps: true },
);

const taskSchema = new mongoose.Schema(
  {
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
    title: { type: String, required: true, trim: true, minlength: 2, maxlength: 160 },
    description: { type: String, trim: true, maxlength: 5000, default: '' },
    status: {
      type: String,
      enum: ['Backlog', 'To Do', 'In Progress', 'In Review', 'Done'],
      default: 'Backlog',
      required: true,
    },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Critical'],
      default: 'Medium',
      required: true,
    },
    assignee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    labels: [{ type: String, trim: true, maxlength: 30 }],
    dueDate: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    subtasks: { type: [subtaskSchema], default: [] },
    attachments: { type: [mongoose.Schema.Types.Mixed], default: [] },
    order: { type: Number, default: 0, required: true },
  },
  { timestamps: true },
);

taskSchema.index({ project: 1, status: 1, order: 1 });
taskSchema.index({ assignee: 1, dueDate: 1 });

export default mongoose.model('Task', taskSchema);
