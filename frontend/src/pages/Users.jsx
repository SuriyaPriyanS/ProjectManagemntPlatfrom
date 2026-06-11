import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import apiClient from '../services/apiClient';
import { useAuthStore } from '../store/useAuth';
import {
  Users as UsersIcon,
  Plus,
  Loader2,
  X,
  AlertCircle,
  UserCheck,
  UserX,
  ShieldAlert,
  ShieldCheck,
  Mail,
  UserPlus
} from 'lucide-react';

const inviteUserSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  first_name: z.string().min(1, 'First name is required').max(100),
  last_name: z.string().min(1, 'Last name is required').max(100),
  roleId: z.preprocess((val) => Number(val), z.number().int().min(1).max(4, 'Select a valid role'))
});

const Users = () => {
  const queryClient = useQueryClient();
  const { user: currentUser, hasPermission } = useAuthStore();

  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Fetch users list
  const { data: users, isLoading } = useQuery({
    queryKey: ['usersList'],
    queryFn: async () => {
      const { data } = await apiClient.get('/users');
      return data.data;
    }
  });

  // Invite user form
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors }
  } = useForm({
    resolver: zodResolver(inviteUserSchema),
    defaultValues: {
      email: '',
      first_name: '',
      last_name: '',
      roleId: '3' // Default to Member
    }
  });

  // Invitation Mutation
  const inviteMutation = useMutation({
    mutationFn: async (newUser) => {
      const { data } = await apiClient.post('/users/invite', newUser);
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['usersList'] });
      reset();
      setInviteModalOpen(false);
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
        setSubmitError(resData?.message || 'Failed to invite user');
      }
    }
  });

  // Role Assignment Mutation
  const updateRoleMutation = useMutation({
    mutationFn: async ({ userId, roleId }) => {
      const { data } = await apiClient.put(`/users/${userId}/roles`, { roleId });
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['usersList'] });
    },
    onError: (err) => {
      alert(err.response?.data?.message || 'Failed to update user role');
    }
  });

  // Deactivate Mutation
  const deactivateMutation = useMutation({
    mutationFn: async (userId) => {
      await apiClient.delete(`/users/${userId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['usersList'] });
    },
    onError: (err) => {
      alert(err.response?.data?.message || 'Failed to deactivate user');
    }
  });

  const onSubmitInvite = (data) => {
    setSubmitError('');
    inviteMutation.mutate(data);
  };

  const getRoleLabel = (role) => {
    switch (role) {
      case 'admin':
        return 'text-rose-500 bg-rose-500/10 border-rose-500/10';
      case 'manager':
        return 'text-amber-500 bg-amber-500/10 border-amber-500/10';
      case 'member':
        return 'text-sky-500 bg-sky-500/10 border-sky-500/10';
      case 'viewer':
        return 'text-slate-500 bg-slate-500/10 border-slate-500/10';
      default:
        return 'text-slate-500 bg-slate-100';
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">User Directory</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">Manage organization team profiles and assign security roles</p>
        </div>
        {hasPermission('users:manage') && (
          <button
            onClick={() => setInviteModalOpen(true)}
            className="inline-flex items-center px-4 py-2.5 bg-sky-500 hover:bg-sky-600 text-white font-semibold rounded-xl transition shadow-lg shadow-sky-500/20"
          >
            <UserPlus className="w-5 h-5 mr-2" />
            Invite Member
          </button>
        )}
      </div>

      {/* Users list table */}
      {isLoading ? (
        <div className="flex justify-center items-center py-20">
          <Loader2 className="w-8 h-8 text-sky-500 animate-spin" />
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80 rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-850/50 border-b border-slate-200 dark:border-slate-800/80 text-xs font-semibold text-slate-500 dark:text-slate-450 uppercase tracking-wider">
                  <th className="px-6 py-4">Name</th>
                  <th className="px-6 py-4">Email</th>
                  <th className="px-6 py-4">Role</th>
                  <th className="px-6 py-4">Status</th>
                  {hasPermission('users:manage') && <th className="px-6 py-4 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                {users?.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/30 transition duration-150">
                    {/* Name */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-350 flex items-center justify-center font-bold uppercase text-[10px]">
                          {u.first_name[0]}{u.last_name[0]}
                        </div>
                        <span className="font-semibold text-slate-800 dark:text-white">
                          {u.first_name} {u.last_name}
                        </span>
                      </div>
                    </td>

                    {/* Email */}
                    <td className="px-6 py-4 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      <div className="flex items-center">
                        <Mail className="w-4 h-4 text-slate-400 mr-2" />
                        {u.email}
                      </div>
                    </td>

                    {/* Role */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded border ${getRoleLabel(u.roles?.[0])}`}>
                        {u.roles?.[0] || 'member'}
                      </span>
                    </td>

                    {/* Status */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      {u.is_active ? (
                        <span className="inline-flex items-center text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                          <UserCheck className="w-4 h-4 mr-1" />
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center text-xs font-semibold text-slate-400">
                          <UserX className="w-4 h-4 mr-1" />
                          Inactive
                        </span>
                      )}
                    </td>

                    {/* Actions */}
                    {hasPermission('users:manage') && (
                      <td className="px-6 py-4 text-right whitespace-nowrap space-x-3">
                        {/* Change role select */}
                        {u.id !== currentUser?.id && (
                          <select
                            defaultValue={
                              u.roles?.[0] === 'admin' ? '1' :
                              u.roles?.[0] === 'manager' ? '2' :
                              u.roles?.[0] === 'member' ? '3' : '4'
                            }
                            onChange={(e) => updateRoleMutation.mutate({ userId: u.id, roleId: Number(e.target.value) })}
                            className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs rounded-lg px-2 py-1 text-slate-700 dark:text-slate-350 focus:outline-none"
                          >
                            <option value="1">Admin</option>
                            <option value="2">Manager</option>
                            <option value="3">Member</option>
                            <option value="4">Viewer</option>
                          </select>
                        )}

                        {/* Deactivate button */}
                        {u.id !== currentUser?.id && u.is_active && (
                          <button
                            onClick={() => {
                              if (confirm(`Deactivate user ${u.first_name}?`)) {
                                deactivateMutation.mutate(u.id);
                              }
                            }}
                            className="text-xs font-semibold text-rose-500 hover:text-rose-600"
                          >
                            Deactivate
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Invite Modal */}
      {inviteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setInviteModalOpen(false)} />
          <div className="relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl p-6 overflow-hidden">
            
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3 mb-5">
              <h3 className="text-lg font-bold text-slate-800 dark:text-white flex items-center">
                <UserPlus className="w-5 h-5 text-sky-500 mr-2" />
                Invite Team Member
              </h3>
              <button
                onClick={() => setInviteModalOpen(false)}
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

            <form onSubmit={handleSubmit(onSubmitInvite)} className="space-y-4">
              {/* Names */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-350 mb-1">
                    First Name *
                  </label>
                  <input
                    type="text"
                    {...register('first_name')}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-850 rounded-lg text-slate-850 dark:text-white placeholder-slate-400 focus:outline-none text-sm"
                    placeholder="John"
                  />
                  {errors.first_name && (
                    <p className="text-rose-500 text-xs mt-1">{errors.first_name.message}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-350 mb-1">
                    Last Name *
                  </label>
                  <input
                    type="text"
                    {...register('last_name')}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-850 rounded-lg text-slate-850 dark:text-white placeholder-slate-400 focus:outline-none text-sm"
                    placeholder="Doe"
                  />
                  {errors.last_name && (
                    <p className="text-rose-500 text-xs mt-1">{errors.last_name.message}</p>
                  )}
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-350 mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  {...register('email')}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-850 rounded-lg text-slate-850 dark:text-white placeholder-slate-400 focus:outline-none text-sm"
                  placeholder="e.g. name@platform.com"
                />
                {errors.email && (
                  <p className="text-rose-500 text-xs mt-1">{errors.email.message}</p>
                )}
              </div>

              {/* Role Select */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-350 mb-1">
                  System Security Role
                </label>
                <select
                  {...register('roleId')}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-850 rounded-lg text-slate-850 dark:text-white focus:outline-none text-sm"
                >
                  <option value="1">Admin (Full Control)</option>
                  <option value="2">Manager (Write / Delete Operational)</option>
                  <option value="3">Member (Write Operational)</option>
                  <option value="4">Viewer (Read Only)</option>
                </select>
              </div>

              {/* Info alert */}
              <div className="bg-sky-500/10 border border-sky-500/15 p-3 rounded-xl flex items-start text-[11px] text-sky-600 dark:text-sky-400 leading-normal">
                <AlertCircle className="w-4 h-4 mr-2 shrink-0 text-sky-500 mt-0.5" />
                <span>Invited team members will be seeded with standard credentials. They can sign in using their email and the default password: <span className="font-mono font-bold select-all">Password123!</span></span>
              </div>

              {/* Submit */}
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setInviteModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-250 font-semibold rounded-lg text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={inviteMutation.isPending}
                  className="px-4 py-2 bg-sky-500 hover:bg-sky-600 text-white font-semibold rounded-lg text-sm flex items-center shadow-lg shadow-sky-500/10 disabled:opacity-50"
                >
                  {inviteMutation.isPending && (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  )}
                  Invite Member
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      
    </div>
  );
};

export default Users;
