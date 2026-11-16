import React from 'react';
import { Download, BookOpen } from 'lucide-react';

interface HomePageProps {
  navigate: (path: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ navigate }) => {
  return (
    <main className="flex-1 flex items-center justify-center px-6 py-24 bg-[#06090e]">
      <div className="max-w-3xl mx-auto text-center space-y-8">
        <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-white tracking-tight leading-tight">
          The Modern SSH Client for Simple Operations
        </h1>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          <button
            type="button"
            onClick={() => navigate('/downloads')}
            className="px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded-xl text-sm flex items-center space-x-2 shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/docs/overview')}
            className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-slate-100 border border-slate-800 hover:border-slate-700 font-semibold rounded-xl text-sm flex items-center space-x-2 transition-all cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-emerald-400" />
            <span>Documentation</span>
          </button>
        </div>
      </div>
    </main>
  );
};
