import React from 'react';

interface FooterProps {
  navigate: (path: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ navigate }) => {
  return (
    <footer className="mt-auto border-t border-slate-800/80 bg-slate-950/80 py-8 px-6">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
        <div className="flex items-center space-x-2">
          <img src="/logo.png" alt="OpTerm" className="w-5 h-5 object-contain" />
          <span className="text-slate-300 font-semibold">OpTerm</span>
          <span>&bull; Created &amp; Engineered by Bezn Project</span>
        </div>

        <div className="flex items-center space-x-5">
          <button
            type="button"
            onClick={() => navigate('/downloads')}
            className="hover:text-emerald-400 transition-colors cursor-pointer"
          >
            Downloads
          </button>
          <button
            type="button"
            onClick={() => navigate('/docs/overview')}
            className="hover:text-emerald-400 transition-colors cursor-pointer"
          >
            Documentation
          </button>
          <button
            type="button"
            onClick={() => navigate('/security')}
            className="hover:text-emerald-400 transition-colors cursor-pointer"
          >
            Security
          </button>
          <a href="/version.json" className="font-mono hover:text-emerald-400 transition-colors">
            version.json
          </a>
        </div>

        <span className="font-mono text-[11px]">support@beznproject.com</span>
      </div>
    </footer>
  );
};
