import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuthStore } from '../store/useAuth';
import { FolderKanban, LogIn, AlertCircle, Eye, EyeOff } from 'lucide-react';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required')
});

const Login = () => {
  const { login } = useAuthStore();
  const navigate = useNavigate();
  
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: ''
    }
  });

  const onSubmit = async (data) => {
    setLoading(true);
    setError('');
    try {
      await login(data.email, data.password);
      navigate('/dashboard');
    } catch (err) {
      console.error(err);
      if (err.response?.data?.error === 'INVALID_CREDENTIALS') {
        setError('Incorrect email or password. Please try again.');
      } else {
        setError('An unexpected error occurred. Please try again later.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 px-4 relative overflow-hidden">
      {/* Background blobs for premium depth */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-sky-500/10 rounded-full blur-3xl animate-pulse" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl animate-pulse delay-1000" />

      <div className="w-full max-w-md bg-slate-900/80 border border-slate-800 rounded-2xl p-8 shadow-2xl backdrop-blur-xl z-10">
        
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex p-3 bg-sky-500/10 rounded-2xl mb-4 border border-sky-500/20 text-sky-400">
            <FolderKanban className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-white">Welcome to AuraPM</h1>
          <p className="text-slate-400 text-sm mt-1">Sleek enterprise project management platform</p>
        </div>

        {/* Error Notification */}
        {error && (
          <div className="mb-6 p-4 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-start text-rose-400 text-sm">
            <AlertCircle className="w-5 h-5 mr-3 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          {/* Email */}
          <div>
            <label className="block text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2">
              Email Address
            </label>
            <input
              type="email"
              {...register('email')}
              placeholder="e.g. admin@platform.com"
              className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700/50 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/10 rounded-xl text-white placeholder-slate-500 transition-all duration-150 input-focus-glow"
            />
            {errors.email && (
              <p className="text-rose-500 text-xs mt-1">{errors.email.message}</p>
            )}
          </div>

          {/* Password */}
          <div>
            <label className="block text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                {...register('password')}
                placeholder="••••••••"
                className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700/50 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/10 rounded-xl text-white placeholder-slate-500 transition-all duration-150 input-focus-glow"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
            {errors.password && (
              <p className="text-rose-500 text-xs mt-1">{errors.password.message}</p>
            )}
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-sky-500 hover:bg-sky-600 active:bg-sky-700 text-white font-semibold rounded-xl transition duration-150 flex items-center justify-center space-x-2 shadow-lg shadow-sky-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <LogIn className="w-5 h-5" />
                <span>Sign In</span>
              </>
            )}
          </button>
        </form>

        {/* Demo Accounts Panel */}
        <div className="mt-8 pt-6 border-t border-slate-800 text-center">
          <h2 className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-3">
            Demo Evaluation Accounts
          </h2>
          <div className="grid grid-cols-2 gap-2 text-left">
            <div className="p-2 bg-slate-850 rounded-lg border border-slate-800 text-xs">
              <p className="font-semibold text-slate-200 truncate">admin@platform.com</p>
              <p className="text-slate-500">Pass: Password123!</p>
            </div>
            <div className="p-2 bg-slate-850 rounded-lg border border-slate-800 text-xs">
              <p className="font-semibold text-slate-200 truncate">manager@platform.com</p>
              <p className="text-slate-500">Pass: Password123!</p>
            </div>
            <div className="p-2 bg-slate-850 rounded-lg border border-slate-800 text-xs">
              <p className="font-semibold text-slate-200 truncate">member@platform.com</p>
              <p className="text-slate-500">Pass: Password123!</p>
            </div>
            <div className="p-2 bg-slate-850 rounded-lg border border-slate-800 text-xs">
              <p className="font-semibold text-slate-200 truncate">viewer@platform.com</p>
              <p className="text-slate-500">Pass: Password123!</p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Login;
