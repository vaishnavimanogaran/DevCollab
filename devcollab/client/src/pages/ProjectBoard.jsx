import { useCallback, useEffect, useMemo, useState } from 'react';
import { DragDropContext, Draggable, Droppable } from '@hello-pangea/dnd';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  CalendarDays,
  CircleDot,
  Filter,
  MessageCircle,
  Plus,
  RotateCcw,
  Users,
} from 'lucide-react';
import TaskEditorModal from '../components/TaskEditorModal.jsx';
import ProjectChat from '../components/ProjectChat.jsx';
import { useWorkspace } from '../hooks/useWorkspace.js';
import { useSocket } from '../hooks/useSocket.js';
import { ROLES } from '../utils/constants.js';
import * as projectService from '../services/project.service.js';
import * as taskService from '../services/task.service.js';

const COLUMNS = [
  { id: 'Backlog', dot: 'bg-slate-400' },
  { id: 'To Do', dot: 'bg-sky-500' },
  { id: 'In Progress', dot: 'bg-amber-500' },
  { id: 'In Review', dot: 'bg-violet-500' },
  { id: 'Done', dot: 'bg-emerald-500' },
];
const PRIORITY_STYLE = {
  Low: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  Medium: 'bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300',
  High: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300',
  Critical: 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300',
};
const initials = (name = '') =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

export default function ProjectBoard() {
  const { projectId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { current, role } = useWorkspace();
  const { socket } = useSocket();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTask, setSelectedTask] = useState(undefined);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [showChat, setShowChat] = useState(false);
  const [filters, setFilters] = useState({
    assignee: '',
    priority: '',
    label: '',
    due: '',
  });
  const canManage = role === ROLES.ADMIN || role === ROLES.MANAGER;
  const hasActiveFilters = Object.values(filters).some(Boolean);
  const labels = useMemo(
    () =>
      [...new Set(tasks.flatMap((task) => task.labels || []))].sort((a, b) =>
        a.localeCompare(b),
      ),
    [tasks],
  );
  const visibleTasks = useMemo(() => {
    const now = new Date();
    const today = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
    );
    const nextWeek = new Date(today);
    nextWeek.setUTCDate(nextWeek.getUTCDate() + 7);
    return tasks.filter((task) => {
      if (
        filters.assignee &&
        String(task.assignee?._id || task.assignee || '') !== filters.assignee
      )
        return false;
      if (filters.priority && task.priority !== filters.priority) return false;
      if (filters.label && !task.labels?.includes(filters.label)) return false;
      if (
        filters.due === 'overdue' &&
        (!task.dueDate || new Date(task.dueDate) >= today || task.status === 'Done')
      )
        return false;
      if (
        filters.due === 'next7' &&
        (!task.dueDate ||
          new Date(task.dueDate) < today ||
          new Date(task.dueDate) > nextWeek ||
          task.status === 'Done')
      )
        return false;
      if (filters.due === 'no-date' && task.dueDate) return false;
      return true;
    });
  }, [tasks, filters]);
  const columns = useMemo(
    () =>
      COLUMNS.map((column) => ({
        ...column,
        tasks: visibleTasks
          .filter((task) => task.status === column.id)
          .sort((a, b) => a.order - b.order),
      })),
    [visibleTasks],
  );

  const refresh = useCallback(async () => {
    if (!current) return;
    setLoading(true);
    setProject(null);
    setTasks([]);
    setMembers([]);
    setOnlineUsers([]);
    setSelectedTask(undefined);
    setFilters({ assignee: '', priority: '', label: '', due: '' });
    try {
      const [nextProject, nextTasks] = await Promise.all([
        projectService.getProject(current._id, projectId),
        taskService.listTasks(current._id, projectId),
      ]);
      setProject(nextProject);
      setTasks(nextTasks);
      setMembers(
        (nextProject.members || [])
          .map((member) => (typeof member === 'object' ? member : null))
          .filter(Boolean),
      );
    } catch (error) {
      toast.error(error.userMessage || 'Could not load this project board.');
    } finally {
      setLoading(false);
    }
  }, [current, projectId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (loading) return;
    const taskId = searchParams.get('task');
    const match = taskId && tasks.find((task) => String(task._id) === taskId);
    if (match) {
      setSelectedTask(match);
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('task');
      setSearchParams(nextParams, { replace: true });
    }
  }, [loading, tasks, searchParams, setSearchParams]);

  useEffect(() => {
    if (!socket || !projectId) return undefined;
    const matchesProject = (event) => String(event.projectId) === String(projectId);
    const reloadTasks = () => {
      taskService
        .listTasks(current._id, projectId)
        .then(setTasks)
        .catch((error) =>
          toast.error(error.userMessage || 'Could not refresh the board.'),
        );
    };
    const onProjectOnline = (event) => {
      if (matchesProject(event)) setOnlineUsers(event.users || []);
    };
    const onUserOnline = (event) => {
      if (!matchesProject(event)) return;
      setOnlineUsers((items) =>
        items.some((item) => item.id === event.user.id) ? items : [...items, event.user],
      );
    };
    const onUserOffline = (event) => {
      if (matchesProject(event))
        setOnlineUsers((items) => items.filter((item) => item.id !== event.userId));
    };
    const onTaskChange = (event) => {
      if (matchesProject(event)) reloadTasks();
    };
    const onTaskDelete = (event) => {
      if (matchesProject(event))
        setTasks((items) => items.filter((item) => item._id !== event.taskId));
    };
    const onProjectError = (event) =>
      toast.error(event.message || 'Project socket access denied.');

    const joinProjectRoom = () => socket.emit('project:join', { projectId });
    const onSocketDisconnect = () => setOnlineUsers([]);

    socket.on('connect', joinProjectRoom);
    socket.on('disconnect', onSocketDisconnect);
    socket.on('project:online', onProjectOnline);
    socket.on('user:online', onUserOnline);
    socket.on('user:offline', onUserOffline);
    socket.on('project:error', onProjectError);
    socket.on('task:created', onTaskChange);
    socket.on('task:updated', onTaskChange);
    socket.on('task:moved', onTaskChange);
    socket.on('task:deleted', onTaskDelete);
    if (socket.connected) joinProjectRoom();

    return () => {
      if (socket.connected) socket.emit('project:leave', { projectId });
      socket.off('connect', joinProjectRoom);
      socket.off('disconnect', onSocketDisconnect);
      socket.off('project:online', onProjectOnline);
      socket.off('user:online', onUserOnline);
      socket.off('user:offline', onUserOffline);
      socket.off('project:error', onProjectError);
      socket.off('task:created', onTaskChange);
      socket.off('task:updated', onTaskChange);
      socket.off('task:moved', onTaskChange);
      socket.off('task:deleted', onTaskDelete);
    };
  }, [socket, projectId, current]);

  const onDragEnd = async ({ source, destination, draggableId }) => {
    if (hasActiveFilters) return;
    if (
      !destination ||
      (source.droppableId === destination.droppableId &&
        source.index === destination.index)
    )
      return;
    const original = tasks;
    const moving = tasks.find((task) => task._id === draggableId);
    if (!moving) return;

    const next = tasks.filter((task) => task._id !== draggableId);
    const targetStatus = destination.droppableId;
    const targetTasks = next
      .filter((task) => task.status === targetStatus)
      .sort((a, b) => a.order - b.order);
    targetTasks.splice(destination.index, 0, { ...moving, status: targetStatus });
    const targetIds = targetTasks.map((task) => task._id);

    const normalized = next.map((task) => {
      if (task.status === targetStatus) {
        const order = targetIds.indexOf(task._id);
        return { ...task, order: order >= 0 ? order : task.order };
      }
      if (task.status === source.droppableId && source.droppableId !== targetStatus) {
        const remaining = next
          .filter((item) => item.status === source.droppableId)
          .sort((a, b) => a.order - b.order);
        return { ...task, order: remaining.findIndex((item) => item._id === task._id) };
      }
      return task;
    });
    normalized.push({ ...moving, status: targetStatus, order: destination.index });
    setTasks(normalized);

    try {
      await taskService.moveTask(
        current._id,
        projectId,
        draggableId,
        targetStatus,
        targetIds,
      );
    } catch (error) {
      setTasks(original);
      toast.error(
        error.userMessage || 'Could not move this task. Your board was restored.',
      );
    }
  };

  const saveTask = async (payload) => {
    if (selectedTask?._id) {
      const updated = await taskService.updateTask(
        current._id,
        projectId,
        selectedTask._id,
        payload,
      );
      setTasks((items) =>
        items.map((item) => (item._id === updated._id ? updated : item)),
      );
      toast.success('Task updated');
    } else {
      const created = await taskService.createTask(current._id, projectId, payload);
      setTasks((items) =>
        items.some((item) => item._id === created._id) ? items : [...items, created],
      );
      toast.success('Task created');
    }
  };

  const removeTask = async () => {
    await taskService.deleteTask(current._id, projectId, selectedTask._id);
    setTasks((items) => items.filter((item) => item._id !== selectedTask._id));
    toast.success('Task deleted');
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl animate-pulse space-y-5">
        <div className="h-8 w-64 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="grid min-h-[65vh] grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
          {COLUMNS.map(({ id }) => (
            <div key={id} className="rounded-xl bg-slate-100 dark:bg-slate-900" />
          ))}
        </div>
      </div>
    );
  }
  if (!project) {
    return (
      <section className="card mx-auto max-w-lg p-8 text-center">
        <h1 className="font-semibold">Project unavailable</h1>
        <p className="mt-2 text-sm text-slate-500">
          You may not have access to this project, or it may have been deleted.
        </p>
        <Link className="btn-secondary mt-5" to="/app/projects">
          <ArrowLeft className="h-4 w-4" /> Back to projects
        </Link>
      </section>
    );
  }

  return (
    <div className="mx-auto max-w-[1600px] space-y-5">
      <div>
        <Link
          to="/app/projects"
          className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-brand-600"
        >
          <ArrowLeft className="h-4 w-4" /> All projects
        </Link>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div className="flex items-center gap-3">
            <span
              className="h-10 w-2 rounded-full"
              style={{ backgroundColor: project.color }}
            />
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">{project.name}</h1>
              <p className="mt-1 text-sm text-slate-500">
                {project.description || 'Project board'} · {tasks.length} task
                {tasks.length === 1 ? '' : 's'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {!!onlineUsers.length && (
              <div
                className="flex -space-x-2"
                aria-label={`${onlineUsers.length} teammates online`}
              >
                {onlineUsers.slice(0, 4).map((onlineUser) => (
                  <span
                    key={onlineUser.id}
                    title={`${onlineUser.name} is online`}
                    className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-emerald-100 text-[9px] font-semibold text-emerald-800 dark:border-slate-950 dark:bg-emerald-900 dark:text-emerald-100"
                  >
                    {initials(onlineUser.name)}
                  </span>
                ))}
                {onlineUsers.length > 4 && (
                  <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-slate-100 text-[9px] dark:border-slate-950 dark:bg-slate-800">
                    +{onlineUsers.length - 4}
                  </span>
                )}
              </div>
            )}
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
              <Users className="h-4 w-4" /> {members.length} members
            </span>
            <button
              type="button"
              onClick={() => setShowChat((value) => !value)}
              className={showChat ? 'btn-primary' : 'btn-secondary'}
            >
              <MessageCircle className="h-4 w-4" /> Chat
            </button>
            {canManage && (
              <button
                type="button"
                onClick={() => setSelectedTask(null)}
                className="btn-primary"
              >
                <Plus className="h-4 w-4" /> Add task
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-4 xl:flex-row">
        <div className="min-w-0 flex-1">
          <section
            className="card mb-3 flex flex-wrap items-center gap-2 p-3"
            aria-label="Filter tasks"
          >
            <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <Filter className="h-4 w-4" /> Filter
            </span>
            <label htmlFor="filter-assignee" className="sr-only">
              Filter by assignee
            </label>
            <select
              id="filter-assignee"
              className="input !w-auto min-w-32 py-1.5 text-xs"
              value={filters.assignee}
              onChange={(event) =>
                setFilters({ ...filters, assignee: event.target.value })
              }
            >
              <option value="">All assignees</option>
              {members.map((member) => (
                <option key={member._id} value={member._id}>
                  {member.name}
                </option>
              ))}
            </select>
            <label htmlFor="filter-priority" className="sr-only">
              Filter by priority
            </label>
            <select
              id="filter-priority"
              className="input !w-auto min-w-28 py-1.5 text-xs"
              value={filters.priority}
              onChange={(event) =>
                setFilters({ ...filters, priority: event.target.value })
              }
            >
              <option value="">All priorities</option>
              {['Low', 'Medium', 'High', 'Critical'].map((priority) => (
                <option key={priority}>{priority}</option>
              ))}
            </select>
            <label htmlFor="filter-label" className="sr-only">
              Filter by label
            </label>
            <select
              id="filter-label"
              className="input !w-auto min-w-28 py-1.5 text-xs"
              value={filters.label}
              onChange={(event) => setFilters({ ...filters, label: event.target.value })}
            >
              <option value="">All labels</option>
              {labels.map((label) => (
                <option key={label}>{label}</option>
              ))}
            </select>
            <label htmlFor="filter-due" className="sr-only">
              Filter by due date
            </label>
            <select
              id="filter-due"
              className="input !w-auto min-w-32 py-1.5 text-xs"
              value={filters.due}
              onChange={(event) => setFilters({ ...filters, due: event.target.value })}
            >
              <option value="">Any due date</option>
              <option value="overdue">Overdue</option>
              <option value="next7">Due in 7 days</option>
              <option value="no-date">No due date</option>
            </select>
            {hasActiveFilters && (
              <button
                type="button"
                className="ml-auto inline-flex items-center gap-1 px-2 py-1 text-xs text-slate-500 hover:text-brand-600"
                onClick={() =>
                  setFilters({ assignee: '', priority: '', label: '', due: '' })
                }
              >
                <RotateCcw className="h-3 w-3" /> Clear
              </button>
            )}
          </section>
          {hasActiveFilters && (
            <p className="mb-2 text-xs text-slate-500">
              Drag-and-drop is paused while filters are active so task order stays
              accurate.
            </p>
          )}
          <DragDropContext onDragEnd={onDragEnd}>
            <div className="flex min-h-[60vh] gap-3 overflow-x-auto pb-3">
              {columns.map((column) => (
                <Droppable
                  key={column.id}
                  droppableId={column.id}
                  isDropDisabled={hasActiveFilters}
                >
                  {(dropProvided, snapshot) => (
                    <section
                      ref={dropProvided.innerRef}
                      {...dropProvided.droppableProps}
                      className={`w-[280px] shrink-0 rounded-xl p-2 transition-colors sm:w-[300px] xl:flex-1 ${snapshot.isDraggingOver ? 'bg-brand-50/80 dark:bg-brand-500/5' : 'bg-slate-100/70 dark:bg-slate-900/60'}`}
                    >
                      <header className="flex items-center justify-between px-2 py-2">
                        <h2 className="flex items-center gap-2 text-sm font-semibold">
                          <span className={`h-2 w-2 rounded-full ${column.dot}`} />
                          {column.id}
                        </h2>
                        <span className="rounded-full bg-white px-2 py-0.5 text-xs text-slate-500 dark:bg-slate-800">
                          {column.tasks.length}
                        </span>
                      </header>
                      <div className="space-y-2">
                        {column.tasks.map((task, index) => (
                          <Draggable key={task._id} draggableId={task._id} index={index}>
                            {(dragProvided, dragSnapshot) => (
                              <article
                                ref={dragProvided.innerRef}
                                {...dragProvided.draggableProps}
                                {...dragProvided.dragHandleProps}
                                onClick={() => setSelectedTask(task)}
                                className={`card cursor-grab p-3.5 active:cursor-grabbing ${dragSnapshot.isDragging ? 'rotate-1 shadow-lg ring-1 ring-brand-300' : 'hover:border-slate-300 dark:hover:border-slate-600'}`}
                                aria-label={`${task.title}, ${task.status}. Open task details.`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <h3 className="text-sm font-medium leading-5">
                                    {task.title}
                                  </h3>
                                  <span
                                    className="shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold"
                                    style={{
                                      backgroundColor: `${project.color}18`,
                                      color: project.color,
                                    }}
                                  >
                                    TASK
                                  </span>
                                </div>
                                {task.description && (
                                  <p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-500">
                                    {task.description}
                                  </p>
                                )}
                                {!!task.labels?.length && (
                                  <div className="mt-3 flex flex-wrap gap-1">
                                    {task.labels.slice(0, 3).map((label) => (
                                      <span
                                        key={label}
                                        className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                                      >
                                        {label}
                                      </span>
                                    ))}
                                  </div>
                                )}
                                <div className="mt-3 flex items-center justify-between gap-2">
                                  <span
                                    className={`rounded-md px-2 py-1 text-[10px] font-medium ${PRIORITY_STYLE[task.priority] || PRIORITY_STYLE.Medium}`}
                                  >
                                    <CircleDot className="mr-1 inline h-3 w-3" />
                                    {task.priority}
                                  </span>
                                  <div className="flex items-center gap-2">
                                    {task.dueDate && (
                                      <span className="inline-flex items-center gap-1 text-[10px] text-slate-500">
                                        <CalendarDays className="h-3 w-3" />
                                        {new Date(task.dueDate).toLocaleDateString(
                                          undefined,
                                          {
                                            month: 'short',
                                            day: 'numeric',
                                            timeZone: 'UTC',
                                          },
                                        )}
                                      </span>
                                    )}
                                    {task.assignee && (
                                      <span
                                        className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-100 text-[9px] font-semibold text-brand-700 dark:bg-brand-500/20 dark:text-brand-300"
                                        title={task.assignee.name}
                                      >
                                        {initials(task.assignee.name)}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </article>
                            )}
                          </Draggable>
                        ))}
                        {dropProvided.placeholder}
                      </div>
                      {canManage && (
                        <button
                          type="button"
                          onClick={() => setSelectedTask({ status: column.id })}
                          className="mt-2 flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-xs text-slate-500 transition hover:bg-white hover:text-brand-600 dark:hover:bg-slate-800"
                        >
                          <Plus className="h-3.5 w-3.5" /> Add task
                        </button>
                      )}
                    </section>
                  )}
                </Droppable>
              ))}
            </div>
          </DragDropContext>
        </div>
        <ProjectChat
          open={showChat}
          onClose={() => setShowChat(false)}
          workspaceId={current._id}
          projectId={projectId}
        />
      </div>

      <TaskEditorModal
        key={selectedTask?._id || 'new-task'}
        open={selectedTask !== undefined}
        task={selectedTask || null}
        members={members}
        role={role}
        onClose={() => setSelectedTask(undefined)}
        onSave={saveTask}
        onDelete={removeTask}
        workspaceId={current._id}
        projectId={projectId}
      />
    </div>
  );
}
