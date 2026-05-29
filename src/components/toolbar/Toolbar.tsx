import React, { useCallback, useState, useRef } from 'react';
import { useEditorStore } from '@/store/editorStore';
import { useProjectStore } from '@/store/projectStore';
import type { Breakpoint } from '@/types/editor';
import { exportToHTML, validateJSON } from '@/engine/exportEngine';
import {
  Undo2, Redo2, Monitor, Tablet, Smartphone,
  Save, Download, Upload, FileJson, ZoomIn, ZoomOut, Maximize2,
  ArrowLeft, CheckCircle2, Loader2, AlertCircle,
} from 'lucide-react';

interface ToolbarButtonProps {
  onClick: () => void;
  title: string;
  children: React.ReactNode;
  active?: boolean;
  disabled?: boolean;
}

const ToolbarButton: React.FC<ToolbarButtonProps> = ({ onClick, title, children, active, disabled }) => (
  <button
    onClick={onClick}
    title={title}
    disabled={disabled}
    className={`w-8 h-8 flex items-center justify-center rounded-md transition-colors ${
      active
        ? 'bg-blue-100 text-blue-600'
        : disabled
          ? 'text-slate-300 cursor-not-allowed'
          : 'text-slate-500 hover:bg-slate-100 hover:text-slate-700'
    }`}
  >
    {children}
  </button>
);

const breakpointButtons: { bp: Breakpoint; icon: React.ReactNode; label: string }[] = [
  { bp: 'desktop', icon: <Monitor size={15} />, label: 'Desktop (1280px)' },
  { bp: 'tablet', icon: <Tablet size={15} />, label: 'Tablet (768px)' },
  { bp: 'mobile', icon: <Smartphone size={15} />, label: 'Mobile (375px)' },
];

export const Toolbar: React.FC = () => {
  const breakpoint = useEditorStore(s => s.breakpoint);
  const setBreakpoint = useEditorStore(s => s.setBreakpoint);
  const zoom = useEditorStore(s => s.zoom);
  const setZoom = useEditorStore(s => s.setZoom);
  const fitToPage = useEditorStore(s => s.fitToPage);
  const undoStack = useEditorStore(s => s.undoStack);
  const redoStack = useEditorStore(s => s.redoStack);
  const undo = useEditorStore(s => s.undo);
  const redo = useEditorStore(s => s.redo);
  const pageTree = useEditorStore(s => s.pageTree);
  const pageSettings = useEditorStore(s => s.pageSettings);

  const saveStatus = useProjectStore(s => s.saveStatus);
  const saveCurrentProject = useProjectStore(s => s.saveCurrentProject);
  const closeProject = useProjectStore(s => s.closeProject);
  const currentProject = useProjectStore(s => s.currentProject);
  const setSaveStatus = useProjectStore(s => s.setSaveStatus);

  const [showExport, setShowExport] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSave = useCallback(() => {
    saveCurrentProject(pageTree, pageSettings);
  }, [saveCurrentProject, pageTree, pageSettings]);

  const handleImportJSON = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileSelected = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const result = validateJSON(content);
      if (result.valid && result.tree) {
        const confirmed = window.confirm(
          'Importing this JSON will replace the current page. This action cannot be undone. Continue?'
        );
        if (confirmed && result.tree) {
          useEditorStore.getState().setPageTree(result.tree);
          setSaveStatus('unsaved');
        }
      } else {
        alert(`Invalid JSON file: ${result.error}`);
      }
    };
    reader.readAsText(file);
    // Reset input so the same file can be imported again
    e.target.value = '';
  }, [setSaveStatus]);

  const handleExportHTML = useCallback(() => {
    const html = exportToHTML(useEditorStore.getState().pageTree);
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'page.html';
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  const handleExportJSON = useCallback(() => {
    const json = JSON.stringify(useEditorStore.getState().pageTree, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'page.json';
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  const saveIcon = () => {
    switch (saveStatus) {
      case 'saving':
        return <Loader2 size={15} className="animate-spin" />;
      case 'unsaved':
        return <Save size={15} className="text-amber-500" />;
      case 'error':
        return <AlertCircle size={15} className="text-red-500" />;
      default:
        return <CheckCircle2 size={15} className="text-green-500" />;
    }
  };

  const saveTitle = () => {
    switch (saveStatus) {
      case 'saving': return 'Saving...';
      case 'unsaved': return 'Unsaved changes - Click to save (Ctrl+S)';
      case 'error': return 'Save error - Click to retry';
      default: return 'All changes saved';
    }
  };

  return (
    <div className="h-12 bg-white border-b border-slate-200 flex items-center px-2 gap-1">
      {/* Back to dashboard */}
      <button
        onClick={closeProject}
        title="Back to Dashboard"
        className="w-8 h-8 flex items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-700 mr-1"
      >
        <ArrowLeft size={15} />
      </button>

      {/* Logo & Project Name */}
      <div className="flex items-center gap-2 mr-3 pr-3 border-r border-slate-200">
        <div className="w-7 h-7 bg-blue-600 rounded-lg flex items-center justify-center">
          <svg viewBox="0 0 24 24" className="w-4 h-4 text-white" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
          </svg>
        </div>
        <div className="flex flex-col">
          <span className="text-sm font-semibold text-slate-700 leading-tight truncate max-w-[160px]">
            {currentProject?.meta.name || 'Website Builder'}
          </span>
        </div>
      </div>

      {/* Undo/Redo with counter */}
      <div className="flex items-center gap-0.5 mr-2 pr-2 border-r border-slate-200">
        <ToolbarButton onClick={undo} title="Undo (Ctrl+Z)" disabled={undoStack.length === 0}>
          <Undo2 size={15} />
        </ToolbarButton>
        <ToolbarButton onClick={redo} title="Redo (Ctrl+Shift+Z)" disabled={redoStack.length === 0}>
          <Redo2 size={15} />
        </ToolbarButton>
        {(undoStack.length > 0 || redoStack.length > 0) && (
          <span className="text-[10px] text-slate-400 font-mono ml-0.5 select-none">
            {undoStack.length}/{undoStack.length + redoStack.length}
          </span>
        )}
      </div>

      {/* Breakpoints */}
      <div className="flex items-center gap-0.5 mr-2 pr-2 border-r border-slate-200">
        {breakpointButtons.map(({ bp, icon, label }) => (
          <ToolbarButton
            key={bp}
            onClick={() => setBreakpoint(bp)}
            title={label}
            active={breakpoint === bp}
          >
            {icon}
          </ToolbarButton>
        ))}
      </div>

      {/* Zoom */}
      <div className="flex items-center gap-0.5 mr-2 pr-2 border-r border-slate-200">
        <ToolbarButton onClick={() => setZoom(zoom - 10)} title="Zoom out">
          <ZoomIn size={15} />
        </ToolbarButton>
        <span className="text-xs font-medium text-slate-600 min-w-[36px] text-center">{zoom}%</span>
        <ToolbarButton onClick={() => setZoom(zoom + 10)} title="Zoom in">
          <ZoomOut size={15} />
        </ToolbarButton>
        <ToolbarButton onClick={fitToPage} title="Fit to page">
          <Maximize2 size={14} />
        </ToolbarButton>
      </div>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Save Status */}
      <div className="flex items-center gap-1.5 mr-2 px-2 py-1 rounded-md bg-slate-50 border border-slate-100">
        {saveIcon()}
        <span className="text-xs text-slate-500 hidden sm:inline">{saveTitle()}</span>
      </div>

      {/* Save button */}
      <ToolbarButton onClick={handleSave} title={saveTitle()}>
        <Save size={15} />
      </ToolbarButton>

      {/* Export */}
      <div className="relative">
        <ToolbarButton onClick={() => setShowExport(!showExport)} title="Export">
          <Download size={15} />
        </ToolbarButton>
        {showExport && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setShowExport(false)} />
            <div className="absolute right-0 top-full mt-1 bg-white border border-slate-200 rounded-lg shadow-lg z-20 py-1 min-w-[160px]">
              <button
                onClick={() => { handleExportHTML(); setShowExport(false); }}
                className="w-full px-3 py-2 text-xs text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2"
              >
                <Download size={12} />
                Export HTML / CSS
              </button>
              <button
                onClick={() => { handleExportJSON(); setShowExport(false); }}
                className="w-full px-3 py-2 text-xs text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2"
              >
                <FileJson size={12} />
                Export JSON
              </button>
              <div className="h-px bg-slate-100 my-1" />
              <button
                onClick={() => { handleImportJSON(); setShowExport(false); }}
                className="w-full px-3 py-2 text-xs text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2"
              >
                <Upload size={12} />
                Import JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                onChange={handleFileSelected}
                className="hidden"
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
};
