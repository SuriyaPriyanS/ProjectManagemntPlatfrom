import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';

const Forbidden = () => {
  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-center items-center px-4">
      <div className="text-center max-w-md bg-slate-800/50 p-8 rounded-2xl border border-slate-700/50 shadow-xl backdrop-blur-md">
        <ShieldAlert className="w-16 h-16 text-rose-500 mx-auto mb-4 animate-bounce" />
        <h1 className="text-4xl font-extrabold text-white mb-2">403</h1>
        <h2 className="text-xl font-semibold text-slate-200 mb-4">Access Denied</h2>
        <p className="text-slate-400 mb-6">
          You do not have the required permissions to view this resource. Please contact your organization administrator if you believe this is an error.
        </p>
        <Link
          to="/"
          className="inline-flex items-center px-5 py-2.5 bg-sky-500 hover:bg-sky-600 text-white font-medium rounded-xl transition duration-150 shadow-lg shadow-sky-500/20"
        >
          Go to Dashboard
        </Link>
      </div>
    </div>
  );
};

export default Forbidden;
