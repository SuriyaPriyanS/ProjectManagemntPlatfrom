import React, { useState, useEffect } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/useAuth';
import {
  LayoutDashboard,
  FolderKanban,
  Users,
  LogOut,
  Moon,
  Sun,
  Menu,
  X,
  User,
  Shield
} from 'lucide-react';

const Layout = () => {
  const { user, logout, hasPermission } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();
  
  const [darkMode, setDarkMode] = useState(true); // default dark mode for premium look
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    // Apply dark mode by default
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    {
      name: 'Dashboard',
      path: '/dashboard',
      icon: LayoutDashboard,
      permission: null
    },
    {
      name: 'Projects',
      path: '/projects',
      icon: FolderKanban,
      permission: 'projects:read'
    },
    {
      name: 'User Directory',
      path: '/users',
      icon: Users,
      permission: 'users:read'
    }
  ];

  const activeClass = (path) => {
    const isDashboard = path === '/dashboard' && location.pathname === '/dashboard';
    const isSubpath = path !== '/dashboard' && location.pathname.startsWith(path);
    return isDashboard || isSubpath
      ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/25'
      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800';
  };

  return (
    <div className="min-h-screen gradient-bg dark:bg-slate-950 flex transition-colors duration-200">
      
      {/* Sidebar for Desktop */}
      <aside className="hidden lg:flex flex-col w-64 glassmorphism dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 m-4 rounded-2xl shadow-xl overflow-hidden">
        {/* Brand / Logo */}
        <div className="h-16 flex items-center px-6 border-b border-slate-200/50 dark:border-slate-800/50">
          <FolderKanban className="w-8 h-8 text-sky-500 mr-3 animate-pulse" />
          <span className="font-extrabold text-xl bg-gradient-to-r from-sky-500 to-indigo-500 bg-clip-text text-transparent">
            AuraPM
          </span>
        </div>

        {/* User Card */}
        <div className="p-4 border-b border-slate-200/30 dark:border-slate-800/30">
          <div className="flex items-center space-x-3 p-2 bg-slate-100/50 dark:bg-slate-800/40 rounded-xl">
            <div className="w-10 h-10 rounded-lg bg-sky-500/10 dark:bg-sky-500/20 flex items-center justify-center text-sky-500">
              <User className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">
                {user?.first_name} {user?.last_name}
              </p>
              <div className="flex items-center text-xs text-slate-500 dark:text-slate-400 capitalize">
                <Shield className="w-3 h-3 text-sky-500 mr-1" />
                {user?.roles?.[0] || 'member'}
              </div>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            if (item.permission && !hasPermission(item.permission)) return null;
            const Icon = item.icon;
            return (
              <Link
                key={item.name}
                to={item.path}
                className={`flex items-center px-4 py-3 rounded-xl text-sm font-medium transition-all duration-150 ${activeClass(
                  item.path
                )}`}
              >
                <Icon className="w-5 h-5 mr-3" />
                {item.name}
              </Link>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-slate-200/50 dark:border-slate-800/50 space-y-2">
          {/* Dark Mode Toggle */}
          <button
            onClick={() => setDarkMode(!darkMode)}
            className="flex items-center justify-between w-full px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <span className="flex items-center">
              {darkMode ? <Sun className="w-5 h-5 mr-3 text-amber-500" /> : <Moon className="w-5 h-5 mr-3 text-sky-500" />}
              {darkMode ? 'Light Theme' : 'Dark Theme'}
            </span>
          </button>
          {/* Logout */}
          <button
            onClick={handleLogout}
            className="flex items-center w-full px-4 py-2.5 rounded-xl text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-colors"
          >
            <LogOut className="w-5 h-5 mr-3" />
            Logout
          </button>
        </div>
      </aside>

      {/* Sidebar for Mobile */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          <aside className="relative flex flex-col w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 h-full p-4">
            <div className="flex items-center justify-between mb-6">
              <span className="font-extrabold text-xl bg-gradient-to-r from-sky-500 to-indigo-500 bg-clip-text text-transparent">
                AuraPM
              </span>
              <button onClick={() => setSidebarOpen(false)}>
                <X className="w-6 h-6 text-slate-600 dark:text-slate-300" />
              </button>
            </div>
            
            <nav className="flex-1 space-y-1">
              {navItems.map((item) => {
                if (item.permission && !hasPermission(item.permission)) return null;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.name}
                    to={item.path}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center px-4 py-3 rounded-xl text-sm font-medium transition-all duration-150 ${activeClass(
                      item.path
                    )}`}
                  >
                    <Icon className="w-5 h-5 mr-3" />
                    {item.name}
                  </Link>
                );
              })}
            </nav>

            <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-2">
              <button
                onClick={() => setDarkMode(!darkMode)}
                className="flex items-center w-full px-4 py-2 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {darkMode ? <Sun className="w-5 h-5 mr-3 text-amber-500" /> : <Moon className="w-5 h-5 mr-3 text-sky-500" />}
                {darkMode ? 'Light Theme' : 'Dark Theme'}
              </button>
              <button
                onClick={handleLogout}
                className="flex items-center w-full px-4 py-2 rounded-xl text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20"
              >
                <LogOut className="w-5 h-5 mr-3" />
                Logout
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile Header */}
        <header className="lg:hidden h-16 flex items-center justify-between px-6 border-b border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 backdrop-blur-md">
          <div className="flex items-center">
            <FolderKanban className="w-8 h-8 text-sky-500 mr-2" />
            <span className="font-extrabold text-lg bg-gradient-to-r from-sky-500 to-indigo-500 bg-clip-text text-transparent">
              AuraPM
            </span>
          </div>
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
          >
            <Menu className="w-6 h-6" />
          </button>
        </header>

        {/* Page Container */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;
