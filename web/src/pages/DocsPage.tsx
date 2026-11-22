import React, { useState } from 'react';
import {
  Search,
  ChevronRight,
  ArrowLeft,
  ArrowRight,
  Info,
  Lightbulb,
  AlertTriangle,
  BookOpen,
  Copy,
  Check,
} from 'lucide-react';
import { DOC_CATEGORIES, DOC_PAGES } from '../data/docsData';
import {
  ArchitectureIllustration,
  EncryptionIllustration,
  SpeedtestIllustration,
  PortForwardIllustration,
} from '../components/Illustrations';
import {
  InteractiveShortcutsFinder,
  TerminalInteractiveDemo,
  DeviceSyncSimulator,
  SpeedtestInteractiveSandbox,
} from '../components/InteractiveDocPlayground';

interface DocsPageProps {
  slug: string;
  navigate: (path: string) => void;
}

export const DocsPage: React.FC<DocsPageProps> = ({ slug, navigate }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedCodeIdx, setCopiedCodeIdx] = useState<number | null>(null);

  const pageIndex = Math.max(
    0,
    DOC_PAGES.findIndex((p) => p.slug === slug)
  );
  const currentPage = DOC_PAGES[pageIndex] || DOC_PAGES[0];
  const prevPage = pageIndex > 0 ? DOC_PAGES[pageIndex - 1] : null;
  const nextPage = pageIndex < DOC_PAGES.length - 1 ? DOC_PAGES[pageIndex + 1] : null;

  const filteredPages = DOC_PAGES.filter(
    (p) =>
      p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.summary.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <main className="flex-1 bg-[#06090e]">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row min-h-[calc(100vh-3.5rem)]">
        {/* Left Docs Sidebar (sticky with independent scroll on desktop) */}
        <aside className="w-full md:w-72 shrink-0 border-b md:border-b-0 md:border-r border-slate-800 bg-slate-950/60 p-5 space-y-5 md:sticky md:top-14 md:h-[calc(100vh-3.5rem)] md:overflow-y-auto">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search documentation..."
              className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <nav className="space-y-5">
            {DOC_CATEGORIES.map((category) => {
              const items = filteredPages.filter((p) => p.category === category);
              if (items.length === 0) return null;
              return (
                <div key={category} className="space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-2">
                    {category}
                  </div>
                  <div className="space-y-0.5">
                    {items.map((item) => {
                      const active = item.slug === currentPage.slug;
                      return (
                        <button
                          key={item.slug}
                          type="button"
                          onClick={() => navigate(`/docs/${item.slug}`)}
                          className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer flex items-center justify-between ${
                            active
                              ? 'bg-emerald-500/15 text-emerald-400 font-semibold border border-emerald-500/30'
                              : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900 border border-transparent'
                          }`}
                        >
                          <span className="truncate">{item.title}</span>
                          {active && <ChevronRight className="w-3.5 h-3.5 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </nav>
        </aside>

        {/* Main Docs Article Content */}
        <article className="flex-1 p-6 sm:p-10 max-w-4xl space-y-8">
          {/* Breadcrumbs */}
          <div className="flex items-center space-x-2 text-xs text-slate-500">
            <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
            <span>Documentation</span>
            <ChevronRight className="w-3 h-3" />
            <span>{currentPage.category}</span>
            <ChevronRight className="w-3 h-3" />
            <span className="text-slate-300">{currentPage.title}</span>
          </div>

          {/* Title & Summary */}
          <header className="space-y-2 border-b border-slate-800 pb-6">
            <h1 className="text-3xl font-bold text-white tracking-tight">
              {currentPage.title}
            </h1>
            <p className="text-sm text-slate-400 leading-relaxed">{currentPage.summary}</p>
          </header>

          {/* Interactive Playground Sandbox */}
          {currentPage.slug === 'shortcuts' && (
            <div className="pt-2">
              <InteractiveShortcutsFinder />
            </div>
          )}
          {currentPage.slug === 'terminal' && (
            <div className="pt-2">
              <TerminalInteractiveDemo />
            </div>
          )}
          {currentPage.slug === 'device-sync' && (
            <div className="pt-2">
              <DeviceSyncSimulator />
            </div>
          )}
          {currentPage.slug === 'network-tools' && (
            <div className="pt-2">
              <SpeedtestInteractiveSandbox />
            </div>
          )}

          {/* Sections */}
          <div className="space-y-7">
            {currentPage.sections.map((sec, idx) => (
              <section key={idx} className="space-y-3">
                {sec.heading && (
                  <h2 className="text-lg font-semibold text-white tracking-tight">
                    {sec.heading}
                  </h2>
                )}

                {sec.diagram === 'architecture' && <ArchitectureIllustration />}
                {sec.diagram === 'encryption' && <EncryptionIllustration />}
                {sec.diagram === 'speedtest' && <SpeedtestIllustration />}
                {sec.diagram === 'port-forwarding' && <PortForwardIllustration />}

                {sec.paragraphs?.map((p, pIdx) => (
                  <p key={pIdx} className="text-sm text-slate-300 leading-relaxed">
                    {p}
                  </p>
                ))}

                {sec.bullets && (
                  <ul className="space-y-2 pl-4 list-disc marker:text-emerald-400 text-sm text-slate-300">
                    {sec.bullets.map((b, bIdx) => (
                      <li key={bIdx} className="leading-relaxed">
                        {b}
                      </li>
                    ))}
                  </ul>
                )}

                {sec.code && (
                  <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
                    <div className="px-4 py-2 border-b border-slate-800 bg-slate-900/60 flex items-center justify-between text-[11px] font-mono text-slate-400">
                      <span>{sec.code.caption || sec.code.lang}</span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(sec.code!.content);
                          setCopiedCodeIdx(idx);
                          setTimeout(() => setCopiedCodeIdx(null), 1500);
                        }}
                        className="flex items-center space-x-1 text-slate-400 hover:text-emerald-400 cursor-pointer"
                      >
                        {copiedCodeIdx === idx ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span className="text-emerald-400">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="p-4 text-xs font-mono text-emerald-300 overflow-x-auto leading-relaxed">
                      <code>{sec.code.content}</code>
                    </pre>
                  </div>
                )}

                {sec.table && (
                  <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-900/60">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-950 border-b border-slate-800 text-slate-400">
                        <tr>
                          {sec.table.headers.map((h) => (
                            <th key={h} className="px-4 py-2.5 font-semibold">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60">
                        {sec.table.rows.map((row, rIdx) => (
                          <tr key={rIdx} className="hover:bg-slate-800/30">
                            {row.map((cell, cIdx) => (
                              <td
                                key={cIdx}
                                className={`px-4 py-2.5 ${
                                  cIdx === 0
                                    ? 'font-mono text-emerald-400 font-semibold'
                                    : 'text-slate-300'
                                }`}
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {sec.callout && (
                  <div
                    className={`p-4 rounded-xl border flex items-start space-x-3 text-xs ${
                      sec.callout.type === 'warning'
                        ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                        : sec.callout.type === 'tip'
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                        : 'bg-sky-500/10 border-sky-500/30 text-sky-200'
                    }`}
                  >
                    {sec.callout.type === 'warning' ? (
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                    ) : sec.callout.type === 'tip' ? (
                      <Lightbulb className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
                    ) : (
                      <Info className="w-4 h-4 shrink-0 mt-0.5 text-sky-400" />
                    )}
                    <div className="space-y-1">
                      <div className="font-semibold">{sec.callout.title}</div>
                      <p className="text-slate-300 leading-relaxed">{sec.callout.text}</p>
                    </div>
                  </div>
                )}
              </section>
            ))}
          </div>

          {/* Previous / Next Navigation */}
          <footer className="pt-8 border-t border-slate-800 flex items-center justify-between gap-4">
            {prevPage ? (
              <button
                type="button"
                onClick={() => navigate(`/docs/${prevPage.slug}`)}
                className="p-3.5 rounded-xl border border-slate-800 bg-slate-900/60 hover:border-emerald-500/40 text-left transition-colors cursor-pointer"
              >
                <div className="text-[10px] text-slate-500 flex items-center space-x-1">
                  <ArrowLeft className="w-3 h-3" />
                  <span>Previous</span>
                </div>
                <div className="text-xs font-semibold text-white mt-0.5">{prevPage.title}</div>
              </button>
            ) : (
              <div />
            )}

            {nextPage && (
              <button
                type="button"
                onClick={() => navigate(`/docs/${nextPage.slug}`)}
                className="p-3.5 rounded-xl border border-slate-800 bg-slate-900/60 hover:border-emerald-500/40 text-right transition-colors cursor-pointer"
              >
                <div className="text-[10px] text-slate-500 flex items-center justify-end space-x-1">
                  <span>Next</span>
                  <ArrowRight className="w-3 h-3" />
                </div>
                <div className="text-xs font-semibold text-white mt-0.5">{nextPage.title}</div>
              </button>
            )}
          </footer>
        </article>
      </div>
    </main>
  );
};
