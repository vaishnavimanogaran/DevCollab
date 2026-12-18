import Activity from '../models/Activity.js';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import User from '../models/User.js';

const STATUSES = ['Backlog', 'To Do', 'In Progress', 'In Review', 'Done'];
const mondayUtc = (date) => {
  const result = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
  const day = result.getUTCDay() || 7;
  result.setUTCDate(result.getUTCDate() - day + 1);
  return result;
};

export async function getWorkspaceAnalytics(workspace) {
  const projectIds = await Project.find({ workspace: workspace._id }).distinct('_id');
  if (!projectIds.length) {
    return {
      summary: { total: 0, completed: 0, inProgress: 0, overdue: 0 },
      tasksByStatus: STATUSES.map((status) => ({ status, count: 0 })),
      completedPerWeek: [],
      workload: [],
      overdueTasks: [],
      recentActivity: [],
    };
  }

  const now = new Date();
  const today = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  const firstWeek = mondayUtc(now);
  firstWeek.setUTCDate(firstWeek.getUTCDate() - 7 * 7);
  const statusQuery = { project: { $in: projectIds } };

  const [
    summaryRows,
    statusRows,
    weeklyRows,
    workloadRows,
    overdueTasks,
    recentActivity,
  ] = await Promise.all([
    Task.aggregate([
      { $match: statusQuery },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'Done'] }, 1, 0] } },
          inProgress: {
            $sum: { $cond: [{ $eq: ['$status', 'In Progress'] }, 1, 0] },
          },
          overdue: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $ne: ['$status', 'Done'] },
                    { $ne: ['$dueDate', null] },
                    { $lt: ['$dueDate', today] },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
    ]),
    Task.aggregate([
      { $match: statusQuery },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Task.aggregate([
      { $match: { ...statusQuery, status: 'Done' } },
      {
        $addFields: {
          completionDate: { $ifNull: ['$completedAt', '$updatedAt'] },
        },
      },
      { $match: { completionDate: { $gte: firstWeek, $lte: now } } },
      {
        $group: {
          _id: {
            $dateTrunc: {
              date: '$completionDate',
              unit: 'week',
              startOfWeek: 'monday',
            },
          },
          completed: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Task.aggregate([
      {
        $match: {
          ...statusQuery,
          status: { $ne: 'Done' },
          assignee: { $ne: null },
        },
      },
      {
        $group: {
          _id: '$assignee',
          activeTasks: { $sum: 1 },
          overdueTasks: {
            $sum: {
              $cond: [
                { $and: [{ $ne: ['$dueDate', null] }, { $lt: ['$dueDate', today] }] },
                1,
                0,
              ],
            },
          },
        },
      },
      { $sort: { activeTasks: -1 } },
    ]),
    Task.find({
      ...statusQuery,
      status: { $ne: 'Done' },
      dueDate: { $lt: today },
    })
      .populate('assignee', 'name avatar')
      .populate('project', 'name color')
      .sort({ dueDate: 1 })
      .limit(8),
    Activity.find({ workspace: workspace._id })
      .populate('actor', 'name avatar')
      .populate('task', 'title')
      .populate('project', 'name')
      .sort({ createdAt: -1 })
      .limit(8),
  ]);

  const weekMap = new Map(
    weeklyRows.map((row) => [new Date(row._id).toISOString(), row.completed]),
  );
  const completedPerWeek = Array.from({ length: 8 }, (_, index) => {
    const start = new Date(firstWeek);
    start.setUTCDate(start.getUTCDate() + index * 7);
    return {
      week: start.toISOString(),
      label: start.toLocaleDateString('en', {
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
      }),
      completed: weekMap.get(start.toISOString()) || 0,
    };
  });
  const workloadUsers = await User.find({
    _id: { $in: workloadRows.map((row) => row._id) },
  }).select('name avatar');
  const usersById = new Map(workloadUsers.map((user) => [String(user._id), user]));
  const tasksByStatus = STATUSES.map((status) => ({
    status,
    count: statusRows.find((row) => row._id === status)?.count || 0,
  }));
  const summary = summaryRows[0] || { total: 0, completed: 0, inProgress: 0, overdue: 0 };

  return {
    summary: {
      total: summary.total,
      completed: summary.completed,
      inProgress: summary.inProgress,
      overdue: summary.overdue,
    },
    tasksByStatus,
    completedPerWeek,
    workload: workloadRows.map((row) => ({
      user: usersById.get(String(row._id)),
      activeTasks: row.activeTasks,
      overdueTasks: row.overdueTasks,
    })),
    overdueTasks,
    recentActivity,
  };
}
