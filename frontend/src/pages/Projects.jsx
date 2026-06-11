import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import apiClient from '../services/apiClient';
import { useAuthStore } from '../store/useAuth';
import {
  FolderKanban,
  Search,
  Plus,
  Calendar,
  User,
  ExternalLink,
  Loader2,
  X,
  PlusCircle
} from 'lucide-react';

const createProjectSchema = z.object({
  name: z.string().min(3, 'Project name must be at least 3 characters long').max(200),
  description: z.string().optional(),
  status: z.enum(['active', 'on_hold', 'completed', 'archived']).default('active'),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date format must be YYYY-MM-DD').or(z.literal('')),
  due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date format must be YYYY-MM-DD').or(z.literal(''))
});

const Projects = () => {
  const { hasPermission } = useAuthStore();
  const queryClient = useQueryClient();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Fetch projects list
  const { data: projects, isLoading } = useQuery({
    queryKey: ['projects', statusFilter, searchTerm],
    queryFn: async () => {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (searchTerm) params.search = searchTerm;
      
      const { data } = await apiClient.get('/projects', { params });
      return data.data;
    }
  });

  // Project creation form
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors }
  } = useForm({
    resolver: zodResolver(createProjectSchema),
    defaultValues: {
      name: '',
      description: '',
      status: 'active',
      start_date: '',
      due_date: ''
    }
  });

  // Mutation for creating project
  const createMutation = useMutation({
    mutationFn: async (newProject) => {
      // Clean dates if empty string
      const payload = { ...newProject };
      if (!payload.start_date) payload.start_date = null;
      if (!payload.due_date) payload.due_date = null;
      if (!payload.description) payload.description = null;
      
      const { data } = await apiClient.post('/projects', payload);
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      reset();
      setModalOpen(false);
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
        setSubmitError(resData?.message || 'Failed to create project');
      }
    }
  });

  const onSubmit = (data) => {
    setSubmitError('');
    createMutation.mutate(data);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active':
        return 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/10';
      case 'completed':
        return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/10';
      case 'on_hold':
        return 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/10';
      case 'archived':
        return 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/10';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-200';
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">Projects</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">Manage and track your active organization workloads</p>
        </div>
        {hasPermission('projects:create') && (
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center px-4 py-2.5 bg-sky-500 hover:bg-sky-600 text-white font-semibold rounded-xl transition duration-150 shadow-lg shadow-sky-500/20"
          >
            <Plus className="w-5 h-5 mr-2" />
            New Project
          </button>
        )}
      </div>

      {/* Filter and search bar */}
      <div className="flex flex-col md:flex-row gap-4 items-center bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200/60 dark:border-slate-800/80 shadow-sm w-full">
        {/* Search */}
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search projects by name or description..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-11 pr-4 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-850 rounded-lg text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
          />
        </div>
        {/* Status select */}
        <div className="w-full md:w-48 shrink-0">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-850 rounded-lg text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="on_hold">On Hold</option>
            <option value="completed">Completed</option>
            <option value="archived">Archived</option>
          </select>
        </div>
      </div>

      {/* Grid of Projects */}
      {isLoading ? (
        <div className="flex justify-center items-center py-20">
          <Loader2 className="w-10 h-10 text-sky-500 animate-spin" />
        </div>
      ) : projects && projects.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((project) => (
            <div
              key={project.id}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/60 dark:border-slate-800/80 shadow-sm hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 transition duration-200 flex flex-col overflow-hidden"
            >
              {/* Top info */}
              <div className="p-6 flex-1 space-y-4">
                <div className="flex items-start justify-between">
                  <span className={`text-[10px] uppercase font-bold tracking-wider px-2.5 py-1 rounded-full border ${getStatusColor(project.status)}`}>
                    {project.status}
                  </span>
                  <Link
                    to={`/projects/${project.id}`}
                    className="text-slate-400 hover:text-sky-500 transition-colors"
                  >
                    <ExternalLink className="w-5 h-5" />
                  </Link>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-800 dark:text-white hover:text-sky-500 transition-colors line-clamp-1">
                    <Link to={`/projects/${project.id}`}>{project.name}</Link>
                  </h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 line-clamp-2 min-h-[40px]">
                    {project.description || 'No description provided.'}
                  </p>
                </div>

                {/* Dates */}
                <div className="flex items-center text-xs text-slate-400 space-x-4">
                  <div className="flex items-center">
                    <Calendar className="w-4 h-4 mr-1.5" />
                    <span>Due: {project.due_date ? new Date(project.due_date).toLocaleDateString() : 'N/A'}</span>
                  </div>
                </div>
              </div>

              {/* Bottom Owner Info */}
              <div className="px-6 py-4 bg-slate-50 dark:bg-slate-850/50 border-t border-slate-200/50 dark:border-slate-800/50 flex items-center justify-between">
                <div className="flex items-center space-x-2 text-xs">
                  <div className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-350 flex items-center justify-center font-bold uppercase text-[10px]">
                    {project.owner_first_name[0]}{project.owner_last_name[0]}
                  </div>
                  <span className="font-medium text-slate-600 dark:text-slate-300">
                    {project.owner_first_name} {project.owner_last_name}
                  </span>
                </div>
                <Link
                  to={`/projects/${project.id}`}
                  className="text-xs font-semibold text-sky-500 hover:text-sky-600"
                >
                  View Tasks &rarr;
                </Link>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/60 dark:border-slate-800/80 p-8 shadow-sm">
          <FolderKanban className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto mb-3 animate-pulse" />
          <h3 className="text-lg font-bold text-slate-800 dark:text-white">No projects found</h3>
          <p className="text-slate-400 text-sm mt-1">Try modifying your query or filters, or add a new project.</p>
        </div>
      )}

      {/* Creation Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Overlay */}
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setModalOpen(false)} />
          {/* Modal Container */}
          <div className="relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl p-6 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3 mb-5">
              <h3 className="text-lg font-bold text-slate-800 dark:text-white flex items-center">
                <PlusCircle className="w-5 h-5 text-sky-500 mr-2" />
                Add New Project
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {submitError && (
              <p className="mb-4 text-xs font-semibold text-rose-500 bg-rose-500/10 border border-rose-500/20 p-2 rounded">
                {submitError}
              </p>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {/* Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-350 mb-1">
                  Project Name *
                </label>
                <input
                  type="text"
                  {...register('name')}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-850 rounded-lg text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                  placeholder="e.g. Aura Mobile App"
                />
                {errors.name && (
                  <p className="text-rose-500 text-xs mt-1">{errors.name.message}</p>
                )}
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-350 mb-1">
                  Description
                </label>
                <textarea
                  {...register('description')}
                  rows={3}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-850 rounded-lg text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                  placeholder="Summarize objectives, requirements, or links..."
                />
                {errors.description && (
                  <p className="text-rose-500 text-xs mt-1">{errors.description.message}</p>
                )}
              </div>

              {/* Dates */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-350 mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    {...register('start_date')}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-850 rounded-lg text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                  />
                  {errors.start_date && (
                    <p className="text-rose-500 text-xs mt-1">{errors.start_date.message}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-350 mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    {...register('due_date')}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-850 rounded-lg text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                  />
                  {errors.due_date && (
                    <p className="text-rose-500 text-xs mt-1">{errors.due_date.message}</p>
                  )}
                </div>
              </div>

              {/* Submit */}
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-250 font-semibold rounded-lg text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="px-4 py-2 bg-sky-500 hover:bg-sky-600 text-white font-semibold rounded-lg text-sm flex items-center shadow-lg shadow-sky-500/10 disabled:opacity-50"
                >
                  {createMutation.isPending && (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  )}
                  Create Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      
    </div>
  );
};

export default Projects;
