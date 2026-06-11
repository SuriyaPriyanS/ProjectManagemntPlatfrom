import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import apiClient from '../services/apiClient';
import { useAuthStore } from '../store/useAuth';
import {
  ArrowLeft,
  Calendar,
  User,
  Plus,
  Loader2,
  X,
  AlertCircle,
  Trash2,
  Edit,
  ArrowRight,
  TrendingUp,
  FolderKanban,
  CheckSquare
} from 'lucide-react';

const createTaskSchema = z.object({
  title: z.string().min(3, 'Task title must be at least 3 characters long').max(300),
  description: z.string().optional(),
  priority: z.enum(['low', 'medium', 'high', 'critical']).default('medium'),
  due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date format must be YYYY-MM-DD').or(z.literal('')),
  assignee_id: z.preprocess((val) => val ? Number(val) : null, z.number().int().positive().nullable()).optional()
});

const ProjectDetails = () => {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const { user, hasPermission } = useAuthStore();

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [submitError, setSubmitError] = useState('');
  
  // Active filters for task view
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');

  // Fetch project details (with stats)
  const { data: projectResponse, isLoading: projectLoading, error: projectErr } = useQuery({
    queryKey: ['project', id],
    queryFn: async () => {
      const { data } = await apiClient.get(`/projects/${id}`);
      return data.data;
    }
  });

  // Fetch project tasks
  const { data: tasks, isLoading: tasksLoading } = useQuery({
    queryKey: ['projectTasks', id, priorityFilter, searchQuery],
    queryFn: async () => {
      const params = {};
      if (priorityFilter) params.priority = priorityFilter;
      if (searchQuery) params.search = searchQuery;
      
      const { data } = await apiClient.get(`/projects/${id}/tasks`, { params });
      return data.data;
    }
  });

  // Fetch team directory (to populate assignee list)
  const { data: teamUsers } = useQuery({
    queryKey: ['teamUsers'],
    queryFn: async () => {
      if (!hasPermission('users:read')) return [];
      const { data } = await apiClient.get('/users');
      return data.data;
    },
    enabled: hasPermission('users:read')
  });

  // Task creation form
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors }
  } = useForm({
    resolver: zodResolver(createTaskSchema),
    defaultValues: {
      title: '',
      description: '',
      priority: 'medium',
      due_date: '',
      assignee_id: ''
    }
  });

  // Task Creation Mutation
  const createTaskMutation = useMutation({
    mutationFn: async (newTask) => {
      const payload = { ...newTask };
      if (!payload.due_date) payload.due_date = null;
      if (!payload.description) payload.description = null;
      if (!payload.assignee_id) payload.assignee_id = null;
      
      const { data } = await apiClient.post(`/projects/${id}/tasks`, payload);
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projectTasks', id] });
      queryClient.invalidateQueries({ queryKey: ['project', id] });
      reset();
      setTaskModalOpen(false);
    },
    onError: (err) => {
      const resData = err.response?.data;
      if (resData?.error === 'VALIDATION_ERROR' && Array.isArray(resData.details)) {
        resData.details.forEach((issue) => {
          setError(issue.field, {
            type: 'server',
            message: issue.message
          });
        });
        setSubmitError('Validation failed. Please correct the highlighted errors.');
      } else {
        setSubmitError(resData?.message || 'Failed to create task');
      }
    }
  });

  // Task Status Update Mutation
  const updateTaskStatusMutation = useMutation({
    mutationFn: async ({ taskId, status }) => {
      const { data } = await apiClient.patch(`/tasks/${taskId}/status`, { status });
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projectTasks', id] });
      queryClient.invalidateQueries({ queryKey: ['project', id] });
    },
    onError: (err) => {
      alert(err.response?.data?.message || 'Unauthorized status transition');
    }
  });

  // Task Delete Mutation
  const deleteTaskMutation = useMutation({
    mutationFn: async (taskId) => {
      await apiClient.delete(`/tasks/${taskId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projectTasks', id] });
      queryClient.invalidateQueries({ queryKey: ['project', id] });
    },
    onError: (err) => {
      alert(err.response?.data?.message || 'Unauthorized task deletion');
    }
  });

  const onSubmitTask = (data) => {
    setSubmitError('');
    createTaskMutation.mutate(data);
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'critical':
        return 'text-rose-500 bg-rose-500/10 border-rose-500/10 dark:bg-rose-500/20';
      case 'high':
        return 'text-amber-500 bg-amber-500/10 border-amber-500/10 dark:bg-amber-500/20';
      case 'medium':
        return 'text-sky-500 bg-sky-500/10 border-sky-500/10 dark:bg-sky-500/20';
      case 'low':
        return 'text-slate-500 bg-slate-500/10 border-slate-500/10 dark:bg-slate-500/20';
      default:
        return 'text-slate-600 bg-slate-100';
    }
  };

  if (projectLoading) {
    return (
      <div className="flex justify-center items-center py-40">
        <Loader2 className="w-10 h-10 text-sky-500 animate-spin" />
      </div>
    );
  }

  if (projectErr || !projectResponse) {
    return (
      <div className="bg-rose-500/15 text-rose-500 p-6 rounded-2xl border border-rose-500/20 max-w-lg mx-auto text-center mt-20">
        <AlertCircle className="w-12 h-12 mx-auto mb-3" />
        <h3 className="text-lg font-bold">Project Details Error</h3>
        <p className="text-sm mt-1">{projectErr?.response?.data?.message || 'Unable to retrieve project details.'}</p>
        <Link to="/projects" className="inline-block mt-4 px-4 py-2 bg-rose-500 text-white rounded-lg text-xs font-semibold">
          Back to Projects
        </Link>
      </div>
    );
  }

  const project = projectResponse;
  const stats = project.stats || { progress: 0, completed: 0, total: 0 };

  const columns = [
    { id: 'todo', title: 'To Do', color: 'bg-slate-100 dark:bg-slate-900 border-slate-200/50 dark:border-slate-800' },
    { id: 'in_progress', title: 'In Progress', color: 'bg-sky-50/40 dark:bg-slate-900 border-sky-100/30 dark:border-sky-950/20' },
    { id: 'in_review', title: 'In Review', color: 'bg-amber-50/40 dark:bg-slate-900 border-amber-100/30 dark:border-amber-950/20' },
    { id: 'done', title: 'Done', color: 'bg-emerald-50/40 dark:bg-slate-900 border-emerald-100/30 dark:border-emerald-950/20' },
    { id: 'cancelled', title: 'Cancelled', color: 'bg-rose-500/5 dark:bg-slate-900 border-rose-500/5 dark:border-rose-950/10' }
  ];

  return (
    <div className="space-y-6">
      
      {/* Back link & Actions */}
      <div className="flex items-center justify-between">
        <Link
          to="/projects"
          className="inline-flex items-center text-sm font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to projects
        </Link>
      </div>

      {/* Hero project overview */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/60 dark:border-slate-800/80 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
        <div className="md:col-span-2 space-y-4">
          <div className="space-y-2">
            <div className="flex items-center space-x-3">
              <h1 className="text-2xl font-bold text-slate-800 dark:text-white">{project.name}</h1>
              <span className="text-xs uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/10">
                {project.status}
              </span>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {project.description || 'No description provided.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center">
              <Calendar className="w-4 h-4 mr-2 text-slate-400" />
              <span>
                Start: {project.start_date ? new Date(project.start_date).toLocaleDateString() : 'N/A'}
              </span>
              <span className="mx-2">&bull;</span>
              <span>
                Due: {project.due_date ? new Date(project.due_date).toLocaleDateString() : 'N/A'}
              </span>
            </div>
            <div className="flex items-center">
              <User className="w-4 h-4 mr-2 text-slate-400" />
              <span>Owner: {project.owner_first_name} {project.owner_last_name}</span>
            </div>
          </div>
        </div>

        {/* Stats breakdown */}
        <div className="bg-slate-50 dark:bg-slate-850 p-4 rounded-xl border border-slate-200/50 dark:border-slate-800/50 space-y-4">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center">
            <TrendingUp className="w-4 h-4 text-sky-500 mr-1.5" />
            Project Progress
          </h4>
          <div className="flex items-center justify-between">
            <span className="text-3xl font-extrabold text-slate-800 dark:text-white">
              {stats.progress}%
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              {stats.completed}/{stats.total} Tasks Completed
            </span>
          </div>
          {/* Progress bar */}
          <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
            <div
              className="bg-gradient-to-r from-sky-500 to-indigo-500 h-full rounded-full transition-all duration-300"
              style={{ width: `${stats.progress}%` }}
            />
          </div>
        </div>
      </div>

      {/* Board filter options */}
      <div className="flex flex-col sm:flex-row gap-4 items-center bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200/60 dark:border-slate-800/80 shadow-sm w-full">
        {/* Search */}
        <div className="relative flex-1 w-full">
          <FolderKanban className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
          <input
            type="text"
            placeholder="Filter tasks by name/desc..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-850 rounded-lg text-slate-850 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-sm"
          />
        </div>
        {/* Priority Filter */}
        <div className="w-full sm:w-40 shrink-0">
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-850 rounded-lg text-slate-850 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-sm"
          >
            <option value="">All Priorities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
        {/* Create Task button */}
        {hasPermission('tasks:create') && (
          <button
            onClick={() => setTaskModalOpen(true)}
            className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2 bg-sky-500 hover:bg-sky-600 text-white font-semibold rounded-lg text-sm transition shadow-lg shadow-sky-500/10 shrink-0"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Add Task
          </button>
        )}
      </div>

      {/* Kanban Board columns */}
      {tasksLoading ? (
        <div className="flex justify-center items-center py-20">
          <Loader2 className="w-8 h-8 text-sky-500 animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {columns.map((col) => {
            const colTasks = tasks?.filter(t => t.status === col.id) || [];
            return (
              <div
                key={col.id}
                className={`${col.color} border p-4 rounded-2xl flex flex-col min-w-0`}
              >
                {/* Header info */}
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-slate-700 dark:text-slate-200 text-sm uppercase tracking-wide">
                    {col.title}
                  </h3>
                  <span className="text-xs bg-slate-200/50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-bold px-2 py-0.5 rounded-full">
                    {colTasks.length}
                  </span>
                </div>

                {/* Task card list */}
                <div className="flex-1 space-y-3 overflow-y-auto task-column-height min-h-[150px] pr-1">
                  {colTasks.length > 0 ? (
                    colTasks.map((t) => (
                      <div
                        key={t.id}
                        className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/80 rounded-xl p-4 shadow-sm hover:shadow transition duration-150 relative space-y-3 group"
                      >
                        {/* Title and tags */}
                        <div className="space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <span className={`text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md border ${getPriorityColor(t.priority)}`}>
                              {t.priority}
                            </span>
                            
                            {/* Delete Button (admin/manager, or member) */}
                            {hasPermission('tasks:delete') && (
                              <button
                                onClick={() => {
                                  if (confirm('Delete this task?')) {
                                    deleteTaskMutation.mutate(t.id);
                                  }
                                }}
                                className="text-slate-400 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity duration-150 shrink-0"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                          <h4 className="font-semibold text-slate-800 dark:text-white text-sm line-clamp-2">
                            {t.title}
                          </h4>
                          {t.description && (
                            <p className="text-xs text-slate-400 line-clamp-2">
                              {t.description}
                            </p>
                          )}
                        </div>

                        {/* Assignee & Actions */}
                        <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800/50 pt-3 text-xs">
                          {/* Assignee info */}
                          <div className="flex items-center space-x-1.5 text-slate-400">
                            {t.assignee_id ? (
                              <>
                                <div className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 flex items-center justify-center font-bold uppercase text-[9px]">
                                  {t.assignee_first_name[0]}{t.assignee_last_name[0]}
                                </div>
                                <span className="font-medium text-slate-500 truncate max-w-[70px]">
                                  {t.assignee_first_name}
                                </span>
                              </>
                            ) : (
                              <span className="text-[10px] text-slate-400 italic">Unassigned</span>
                            )}
                          </div>

                          {/* Quick transition dropdown/clicker */}
                          <div className="flex items-center space-x-1">
                            {/* Left transition */}
                            {col.id !== 'todo' && (
                              <button
                                onClick={() => {
                                  const statuses = ['todo', 'in_progress', 'in_review', 'done', 'cancelled'];
                                  const idx = statuses.indexOf(col.id);
                                  updateTaskStatusMutation.mutate({ taskId: t.id, status: statuses[idx - 1] });
                                }}
                                className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-400 hover:text-slate-700"
                                title="Move Left"
                              >
                                <ArrowLeft className="w-3 h-3" />
                              </button>
                            )}
                            {/* Right transition */}
                            {col.id !== 'done' && col.id !== 'cancelled' && (
                              <button
                                onClick={() => {
                                  const statuses = ['todo', 'in_progress', 'in_review', 'done', 'cancelled'];
                                  const idx = statuses.indexOf(col.id);
                                  updateTaskStatusMutation.mutate({ taskId: t.id, status: statuses[idx + 1] });
                                }}
                                className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-400 hover:text-slate-700"
                                title="Move Right"
                              >
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>

                      </div>
                    ))
                  ) : (
                    <div className="h-20 flex items-center justify-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl text-slate-400 text-xs italic">
                      Empty column
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Task Creation Modal */}
      {taskModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setTaskModalOpen(false)} />
          <div className="relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl p-6 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3 mb-5">
              <h3 className="text-lg font-bold text-slate-800 dark:text-white flex items-center">
                <CheckSquare className="w-5 h-5 text-sky-500 mr-2" />
                Add Task to Project
              </h3>
              <button
                onClick={() => setTaskModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-250"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {submitError && (
              <p className="mb-4 text-xs font-semibold text-rose-500 bg-rose-500/10 border border-rose-500/20 p-2 rounded">
                {submitError}
              </p>
            )}

            <form onSubmit={handleSubmit(onSubmitTask)} className="space-y-4">
              {/* Title */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-350 mb-1">
                  Task Title *
                </label>
                <input
                  type="text"
                  {...register('title')}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-850 rounded-lg text-slate-850 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-sm"
                  placeholder="e.g. Design user roles screen"
                />
                {errors.title && (
                  <p className="text-rose-500 text-xs mt-1">{errors.title.message}</p>
                )}
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-350 mb-1">
                  Description
                </label>
                <textarea
                  {...register('description')}
                  rows={2}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-850 rounded-lg text-slate-850 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-sm"
                  placeholder="Explain step-by-step instructions..."
                />
                {errors.description && (
                  <p className="text-rose-500 text-xs mt-1">{errors.description.message}</p>
                )}
              </div>

              {/* Assignee & Priority */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-350 mb-1">
                    Assignee
                  </label>
                  <select
                    {...register('assignee_id')}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-850 rounded-lg text-slate-850 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-sm"
                  >
                    <option value="">Unassigned</option>
                    {teamUsers?.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.first_name} {u.last_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-350 mb-1">
                    Priority
                  </label>
                  <select
                    {...register('priority')}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-850 rounded-lg text-slate-850 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-sm"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                  {errors.priority && (
                    <p className="text-rose-500 text-xs mt-1">{errors.priority.message}</p>
                  )}
                </div>
              </div>

              {/* Due Date */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-350 mb-1">
                  Due Date
                </label>
                <input
                  type="date"
                  {...register('due_date')}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-850 rounded-lg text-slate-850 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-sm"
                />
                {errors.due_date && (
                  <p className="text-rose-500 text-xs mt-1">{errors.due_date.message}</p>
                )}
              </div>

              {/* Submit */}
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setTaskModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-250 font-semibold rounded-lg text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createTaskMutation.isPending}
                  className="px-4 py-2 bg-sky-500 hover:bg-sky-600 text-white font-semibold rounded-lg text-sm flex items-center shadow-lg shadow-sky-500/10 disabled:opacity-50"
                >
                  {createTaskMutation.isPending && (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  )}
                  Create Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      
    </div>
  );
};

export default ProjectDetails;
