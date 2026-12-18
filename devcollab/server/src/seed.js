import { connectDB, disconnectDB } from './config/db.js';
import Activity from './models/Activity.js';
import Comment from './models/Comment.js';
import Project from './models/Project.js';
import Task from './models/Task.js';
import User from './models/User.js';
import Workspace from './models/Workspace.js';
import { ROLES } from './utils/constants.js';

const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'DevCollabDemo2026!';
if (process.env.NODE_ENV === 'production') {
  console.error('The demo seed is disabled when NODE_ENV=production.');
  process.exit(1);
}

const accounts = [
  { key: 'admin', name: 'Alex Morgan', email: 'admin@devcollab.demo', role: ROLES.ADMIN },
  {
    key: 'manager',
    name: 'Jordan Lee',
    email: 'manager@devcollab.demo',
    role: ROLES.MANAGER,
  },
  {
    key: 'developer1',
    name: 'Sam Rivera',
    email: 'sam@devcollab.demo',
    role: ROLES.DEVELOPER,
  },
  {
    key: 'developer2',
    name: 'Taylor Chen',
    email: 'taylor@devcollab.demo',
    role: ROLES.DEVELOPER,
  },
];

const projectSeeds = [
  {
    name: 'Website Refresh',
    description: 'A focused sprint to make the DevCollab experience clearer and faster.',
    color: '#4f46e5',
    tasks: [
      ['Audit current navigation', 'Done', 'Medium', 'manager', ['research'], -14],
      ['Map the onboarding flow', 'Done', 'High', 'developer1', ['product', 'ux'], -9],
      ['Set up component tokens', 'Done', 'High', 'developer2', ['frontend'], -7],
      ['Draft release checklist', 'Done', 'Low', 'manager', ['planning'], -5],
      ['Create responsive header', 'In Progress', 'High', 'developer1', ['frontend'], 2],
      [
        'Implement workspace switcher',
        'In Progress',
        'Critical',
        'developer2',
        ['frontend'],
        1,
      ],
      ['Review landing page copy', 'In Review', 'Medium', 'manager', ['content'], 3],
      ['Add keyboard focus states', 'To Do', 'High', 'developer1', ['accessibility'], 5],
      ['Tune mobile project cards', 'To Do', 'Medium', 'developer2', ['frontend'], 6],
      ['Measure page performance', 'To Do', 'Medium', 'manager', ['quality'], 8],
      ['Polish empty states', 'Backlog', 'Low', 'developer1', ['design'], null],
      ['Add project search hints', 'Backlog', 'Low', 'developer2', ['product'], null],
      [
        'Review contrast ratios',
        'In Progress',
        'High',
        'developer1',
        ['accessibility'],
        -2,
      ],
      ['Document component usage', 'Backlog', 'Medium', 'manager', ['docs'], null],
      ['Test invite acceptance flow', 'To Do', 'Critical', 'developer2', ['quality'], 4],
    ],
  },
  {
    name: 'Realtime Collaboration',
    description:
      'Improve live team coordination across tasks, comments, and notifications.',
    color: '#0891b2',
    tasks: [
      ['Define socket event contract', 'Done', 'High', 'manager', ['architecture'], -12],
      ['Join project room on open', 'Done', 'Critical', 'developer1', ['realtime'], -10],
      ['Show teammate presence', 'Done', 'Medium', 'developer2', ['realtime'], -8],
      ['Persist project messages', 'Done', 'High', 'developer1', ['backend'], -6],
      [
        'Broadcast task status changes',
        'In Progress',
        'Critical',
        'developer2',
        ['realtime'],
        1,
      ],
      [
        'Add mention notifications',
        'In Progress',
        'High',
        'developer1',
        ['notifications'],
        2,
      ],
      ['Handle reconnect gracefully', 'In Review', 'High', 'manager', ['quality'], 3],
      ['Add unread notification count', 'To Do', 'Medium', 'developer2', ['frontend'], 5],
      ['Show typing indicators', 'To Do', 'Low', 'developer1', ['realtime'], 7],
      ['Keep chat scroll position', 'To Do', 'Medium', 'developer2', ['frontend'], 8],
      ['Verify access revocation', 'Backlog', 'Critical', 'manager', ['security'], null],
      [
        'Test multiple project tabs',
        'Backlog',
        'Medium',
        'developer1',
        ['quality'],
        null,
      ],
      ['Improve message timestamps', 'In Progress', 'Low', 'developer2', ['polish'], -1],
      ['Add notification preferences', 'Backlog', 'Low', 'manager', ['product'], null],
      ['Document reviewer demo flow', 'Backlog', 'Medium', 'developer1', ['docs'], null],
    ],
  },
];

async function saveDemoUser(account) {
  let user = await User.findOne({ email: account.email }).select('+password');
  if (!user) user = new User({ email: account.email });
  user.name = account.name;
  user.email = account.email;
  user.password = DEMO_PASSWORD;
  await user.save();
  return user;
}

async function saveProject(workspace, users, seed) {
  const memberIds = Object.values(users).map((user) => user._id);
  return Project.findOneAndUpdate(
    { workspace: workspace._id, name: seed.name },
    {
      $set: {
        workspace: workspace._id,
        name: seed.name,
        description: seed.description,
        color: seed.color,
        members: memberIds,
        createdBy: users.manager._id,
      },
    },
    {
      upsert: true,
      returnDocument: 'after',
      runValidators: true,
      setDefaultsOnInsert: true,
    },
  );
}

async function saveTasks(workspace, project, users, seeds) {
  const statusOrders = new Map();
  const savedTasks = [];
  for (const [
    index,
    [title, status, priority, assigneeKey, labels, dueOffset],
  ] of seeds.entries()) {
    const order = statusOrders.get(status) || 0;
    statusOrders.set(status, order + 1);
    const dueDate =
      dueOffset === null ? null : new Date(Date.now() + dueOffset * 24 * 60 * 60 * 1000);
    const task = await Task.findOneAndUpdate(
      { project: project._id, title },
      {
        $set: {
          project: project._id,
          title,
          description: `${title}. Coordinate with the project team and share progress in the task discussion.`,
          status,
          priority,
          assignee: users[assigneeKey]._id,
          reporter: users.manager._id,
          labels,
          dueDate,
          completedAt: status === 'Done' ? new Date() : null,
          order,
        },
      },
      {
        upsert: true,
        returnDocument: 'after',
        runValidators: true,
        setDefaultsOnInsert: true,
      },
    );
    savedTasks[index] = task;
  }
  return savedTasks;
}

async function seedDemoData() {
  const users = {};
  for (const account of accounts) users[account.key] = await saveDemoUser(account);

  let workspace = await Workspace.findOne({
    owner: users.admin._id,
    name: 'DevCollab Demo Workspace',
  });
  if (!workspace) workspace = new Workspace();
  workspace.name = 'DevCollab Demo Workspace';
  workspace.description = 'A sample team space for reviewing DevCollab.';
  workspace.owner = users.admin._id;
  workspace.members = accounts.map((account) => ({
    user: users[account.key]._id,
    role: account.role,
  }));
  await workspace.save();

  const projects = [];
  const projectTasks = [];
  for (const seed of projectSeeds) {
    const project = await saveProject(workspace, users, seed);
    const tasks = await saveTasks(workspace, project, users, seed.tasks);
    projects.push(project);
    projectTasks.push(tasks);
  }

  for (const [projectIndex, project] of projects.entries()) {
    const sampleTasks = projectTasks[projectIndex];
    const comments = [
      {
        task: sampleTasks[1],
        author: users.manager,
        content: 'Great progress. Can we keep the keyboard flow in the review checklist?',
      },
      {
        task: sampleTasks[4],
        author: users.developer2,
        content:
          'The first pass is ready. I will share a preview for the team to review.',
      },
    ];
    for (const comment of comments) {
      await Comment.updateOne(
        {
          workspace: workspace._id,
          project: project._id,
          task: comment.task._id,
          author: comment.author._id,
          content: comment.content,
        },
        {
          $setOnInsert: {
            workspace: workspace._id,
            project: project._id,
            task: comment.task._id,
            author: comment.author._id,
            content: comment.content,
            mentions: [],
          },
        },
        { upsert: true },
      );
    }

    const activityItems = [
      {
        task: sampleTasks[0],
        actor: users.admin,
        type: 'task_created',
        summary: `Created “${sampleTasks[0].title}”`,
      },
      {
        task: sampleTasks[4],
        actor: users.developer1,
        type: 'task_moved',
        summary: `Moved “${sampleTasks[4].title}” to In Progress`,
      },
      {
        task: sampleTasks[1],
        actor: users.manager,
        type: 'comment_added',
        summary: `Commented on “${sampleTasks[1].title}”`,
      },
    ];
    for (const item of activityItems) {
      await Activity.updateOne(
        {
          workspace: workspace._id,
          project: project._id,
          task: item.task._id,
          actor: item.actor._id,
          type: item.type,
          summary: item.summary,
        },
        {
          $setOnInsert: {
            workspace: workspace._id,
            project: project._id,
            task: item.task._id,
            actor: item.actor._id,
            type: item.type,
            summary: item.summary,
            metadata: {},
          },
        },
        { upsert: true },
      );
    }
  }

  console.log(`Demo workspace: ${workspace.name}`);
  console.log(`Demo password: ${DEMO_PASSWORD}`);
  for (const account of accounts) console.log(`${account.role}: ${account.email}`);
  console.log(`Projects: ${projects.map((project) => project.name).join(', ')}`);
  console.log(`Tasks: ${projectTasks.reduce((count, items) => count + items.length, 0)}`);
}

try {
  await connectDB();
  await seedDemoData();
} catch (error) {
  console.error('Demo seed failed:', error);
  process.exitCode = 1;
} finally {
  await disconnectDB().catch((error) => {
    console.error('Could not close the MongoDB connection:', error);
    process.exitCode = 1;
  });
}
