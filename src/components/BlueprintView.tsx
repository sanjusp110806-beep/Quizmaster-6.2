import { Check, Copy, Download, FileCode2 } from 'lucide-react';
import JSZip from 'jszip';
import { useMemo, useState } from 'react';
import { SPRING_BLUEPRINT_FILES, type BlueprintFile } from '../data/springBlueprint';

interface BlueprintViewProps {
  onNotify: (kind: 'success' | 'error' | 'info', message: string) => void;
}

const CATEGORIES: ('All' | BlueprintFile['category'])[] = ['All', 'SQL', 'Config', 'Java', 'Thymeleaf', 'Guide'];

export function BlueprintView({ onNotify }: BlueprintViewProps) {
  const [category, setCategory] = useState<'All' | BlueprintFile['category']>('All');
  const [selectedPath, setSelectedPath] = useState<string>(SPRING_BLUEPRINT_FILES[0]?.path ?? '');
  const [copied, setCopied] = useState(false);
  const [zipping, setZipping] = useState(false);

  const visibleFiles = useMemo(
    () => (category === 'All' ? SPRING_BLUEPRINT_FILES : SPRING_BLUEPRINT_FILES.filter((f) => f.category === category)),
    [category]
  );

  const activeFile = visibleFiles.find((f) => f.path === selectedPath) ?? visibleFiles[0] ?? SPRING_BLUEPRINT_FILES[0];

  const handleCopy = async () => {
    if (!activeFile) return;
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      onNotify('success', `Copied ${activeFile.label}.`);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify('error', 'Clipboard access is unavailable in this browser.');
    }
  };

  const handleDownloadZip = async () => {
    setZipping(true);
    try {
      const zip = new JSZip();
      const root = zip.folder('amc-quizmaster-springboot');
      if (root) {
        for (const file of SPRING_BLUEPRINT_FILES) {
          root.file(file.path, file.content);
        }
      }
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'amc-quizmaster-springboot.zip';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      onNotify('success', 'Downloaded Java 21 Spring Boot + MySQL 8 project archive.');
    } catch {
      onNotify('error', 'Could not create the project zip archive.');
    } finally {
      setZipping(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-10 py-10 space-y-7">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#4338ca]">
            Reference Source Pack
          </p>
          <h1 className="mt-2 font-display-condensed text-4xl sm:text-5xl font-black uppercase leading-none text-[#0f1222]">
            Java 21 &amp; MySQL 8 Blueprint
          </h1>
          <p className="mt-2 text-sm text-[#565b73] max-w-2xl">
            While the live preview runs immediately on Node.js and SQLite, download this companion Spring Boot + Thymeleaf + Maven + MySQL 8 package with the exact <code className="font-mono text-[#0f1222]">quizmaster</code> schema and VS Code setup guide.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleDownloadZip()}
          disabled={zipping}
          className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-[14px] brand-gradient text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="h-4 w-4" /> {zipping ? 'Building archive...' : 'Download Project (.zip)'}
        </button>
      </div>

      {/* Category filters */}
      <div className="flex flex-wrap items-center gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              setCategory(cat);
              const first = cat === 'All' ? SPRING_BLUEPRINT_FILES[0] : SPRING_BLUEPRINT_FILES.find((f) => f.category === cat);
              if (first) setSelectedPath(first.path);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
              category === cat
                ? 'bg-[#0f1222] border-[#0f1222] text-white'
                : 'bg-white border-[#e2e5f1] text-[#33384f] hover:border-[#2563eb]/50'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* File explorer + code viewer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <aside className="lg:col-span-4 rounded-[22px] bg-white border border-[#e2e5f1] p-3 space-y-1">
          {visibleFiles.map((file) => {
            const active = file.path === activeFile?.path;
            return (
              <button
                key={file.path}
                type="button"
                onClick={() => setSelectedPath(file.path)}
                className={`w-full flex items-start gap-3 text-left rounded-xl px-3.5 py-3 transition-colors cursor-pointer ${
                  active ? 'bg-[#eff6ff] text-[#2563eb]' : 'hover:bg-[#f8f9fd] text-[#0f1222]'
                }`}
              >
                <FileCode2 className="h-4 w-4 mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-semibold truncate">{file.label}</div>
                  <div className="font-mono text-[11px] text-[#565b73] truncate">{file.path}</div>
                </div>
              </button>
            );
          })}
        </aside>

        <div className="lg:col-span-8 rounded-[22px] bg-[#0f1222] border border-[#1e243d] overflow-hidden">
          <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-white/10">
            <div className="min-w-0">
              <div className="font-mono text-xs text-[#93c5fd] truncate">{activeFile?.path}</div>
            </div>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 shrink-0 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" /> Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" /> Copy file
                </>
              )}
            </button>
          </div>
          <pre className="p-5 overflow-x-auto max-h-[600px] text-[12.5px] leading-relaxed font-mono text-[#e2e8f0]">
            <code>{activeFile?.content}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}
