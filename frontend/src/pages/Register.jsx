import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  FolderKanban,
  UserPlus,
  AlertCircle,
  Eye,
  EyeOff,
} from "lucide-react";

import { useAuthStore } from "../store/useAuth";

const ROLES = {
  ADMIN: "admin",
  MANAGER: "manager",
  MEMBER: "member",
  VIEWER: "viewer",
};

const registerSchema = z
  .object({
    first_name: z.string().min(2, "First Name is required"),
    last_name: z.string().min(2, "Last Name is required"),
    email: z.string().email("Please enter a valid email"),
    role: z.string().min(1, "Please select a role"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(1, "Confirm Password is required"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

const Register = () => {
  const navigate = useNavigate();
  const { register: registerUser } = useAuthStore();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      first_name: "",
      last_name: "",
      email: "",
      role: "",
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (data) => {
    setLoading(true);
    setError("");

    try {
      const user = await registerUser({
        first_name: data.first_name,
        last_name: data.last_name,
        email: data.email,
        password: data.password,
        role: data.role,
      });

      reset();

      // Role Based Navigation
      if (user?.roles?.includes("admin")) {
        navigate("/admin/dashboard");
      } else if (user?.roles?.includes("manager")) {
        navigate("/manager/dashboard");
      } else if (user?.roles?.includes("member")) {
        navigate("/member/dashboard");
      } else {
        navigate("/viewer/dashboard");
      }
    } catch (err) {
      console.error(err);

      setError(
        err?.response?.data?.message ||
          "Registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 px-4 relative overflow-hidden">
      {/* Background Blur Effects */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-sky-500/10 rounded-full blur-3xl animate-pulse" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl animate-pulse delay-1000" />

      <div className="w-full max-w-md bg-slate-900/80 border border-slate-800 rounded-2xl p-8 shadow-2xl backdrop-blur-xl z-10">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex p-3 bg-sky-500/10 rounded-2xl mb-4 border border-sky-500/20 text-sky-400">
            <FolderKanban className="w-8 h-8" />
          </div>

          <h1 className="text-2xl font-bold text-white">
            Create Account
          </h1>

          <p className="text-slate-400 text-sm mt-1">
            Register to AuraPM Project Management Platform
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-start text-rose-400 text-sm">
            <AlertCircle className="w-5 h-5 mr-3 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-5"
        >
          {/* First Name */}
          <div>
            <label className="block text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2">
              First Name
            </label>

            <input
              type="text"
              {...register("first_name")}
              placeholder="Enter First Name"
              className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-white"
            />

            {errors.first_name && (
              <p className="text-rose-500 text-xs mt-1">
                {errors.first_name.message}
              </p>
            )}
          </div>

          {/* Last Name */}
          <div>
            <label className="block text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2">
              Last Name
            </label>

            <input
              type="text"
              {...register("last_name")}
              placeholder="Enter Last Name"
              className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-white"
            />

            {errors.last_name && (
              <p className="text-rose-500 text-xs mt-1">
                {errors.last_name.message}
              </p>
            )}
          </div>

          {/* Email */}
          <div>
            <label className="block text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2">
              Email Address
            </label>

            <input
              type="email"
              {...register("email")}
              placeholder="example@gmail.com"
              className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-white"
            />

            {errors.email && (
              <p className="text-rose-500 text-xs mt-1">
                {errors.email.message}
              </p>
            )}
          </div>

          {/* Role */}
          <div>
            <label className="block text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2">
              Select Role
            </label>

            <select
              {...register("role")}
              className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-white"
            >
              <option value="">Choose Role</option>
              <option value={ROLES.ADMIN}>Admin</option>
              <option value={ROLES.MANAGER}>Manager</option>
              <option value={ROLES.MEMBER}>Member</option>
              <option value={ROLES.VIEWER}>Viewer</option>
            </select>

            {errors.role && (
              <p className="text-rose-500 text-xs mt-1">
                {errors.role.message}
              </p>
            )}
          </div>

          {/* Password */}
          <div>
            <label className="block text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2">
              Password
            </label>

            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                {...register("password")}
                placeholder="Enter Password"
                className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-white"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
              >
                {showPassword ? (
                  <EyeOff size={20} />
                ) : (
                  <Eye size={20} />
                )}
              </button>
            </div>

            {errors.password && (
              <p className="text-rose-500 text-xs mt-1">
                {errors.password.message}
              </p>
            )}
          </div>

          {/* Confirm Password */}
          <div>
            <label className="block text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2">
              Confirm Password
            </label>

            <input
              type={showPassword ? "text" : "password"}
              {...register("confirmPassword")}
              placeholder="Confirm Password"
              className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-white"
            />

            {errors.confirmPassword && (
              <p className="text-rose-500 text-xs mt-1">
                {errors.confirmPassword.message}
              </p>
            )}
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-sky-500 hover:bg-sky-600 text-white font-semibold rounded-xl transition duration-150 flex items-center justify-center space-x-2 shadow-lg shadow-sky-500/20 disabled:opacity-50"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <UserPlus className="w-5 h-5" />
                <span>Create Account</span>
              </>
            )}
          </button>
        </form>

        {/* Login Link */}
        <div className="mt-6 text-center">
          <span className="text-slate-400 text-sm">
            Already have an account?
          </span>

          <Link
            to="/login"
            className="ml-2 text-sky-400 hover:text-sky-300 text-sm font-medium"
          >
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Register;