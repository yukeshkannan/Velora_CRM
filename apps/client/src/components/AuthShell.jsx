import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import Logo from './Logo';

const AuthShell = ({ title, subtitle, headerMarginClass = 'mb-6', children }) => (
  <div
    className="h-screen max-h-screen overflow-hidden bg-slate-50 flex flex-col justify-between font-sans selection:bg-slate-200 selection:text-slate-900 antialiased"
    style={{ fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" }}
  >
    <header className="w-full max-w-6xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between shrink-0">
      <Link to="/" className="flex items-center">
        <Logo size={42} variant="dark" />
      </Link>

      <Link
        to="/login"
        className="px-3.5 py-1.5 rounded-full border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:border-slate-900 hover:text-slate-900 transition-all shadow-2xs flex items-center gap-1.5"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign in
      </Link>
    </header>

    <div className="flex-1 flex flex-col items-center justify-center p-3 sm:p-4 w-full my-auto shrink-0">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-[400px] bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 shadow-xl shadow-slate-900/5 text-left"
      >
        <div className={`${headerMarginClass} text-center sm:text-left`}>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight mb-1">
            {title}
          </h1>
          <p className="text-xs text-slate-600 font-normal leading-relaxed">
            {subtitle}
          </p>
        </div>
        {children}
      </motion.div>
    </div>

    <footer className="w-full py-2.5 text-center text-[11px] text-slate-400 font-medium shrink-0">
      © {new Date().getFullYear()} Velora Inc. All rights reserved.
    </footer>
  </div>
);

export default AuthShell;
