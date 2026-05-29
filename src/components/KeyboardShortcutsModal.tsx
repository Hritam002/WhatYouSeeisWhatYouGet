import React from 'react';
import { X, Keyboard } from 'lucide-react';

interface ShortcutGroup {
  title: string;
  shortcuts: { keys: string; desc: string }[];
}

const GROUPS: ShortcutGroup[] = [
  {
    title: 'Edit',
    shortcuts: [
      { keys: 'Ctrl+Z', desc: 'Undo' },
      { keys: 'Ctrl+Shift+Z', desc: 'Redo' },
      { keys: 'Ctrl+S', desc: 'Save project' },
      { keys: 'Ctrl+D', desc: 'Duplicate element' },
      { keys: 'Ctrl+C', desc: 'Copy element' },
      { keys: 'Ctrl+V', desc: 'Paste element' },
      { keys: 'Delete / Backspace', desc: 'Delete element' },
    ],
  },
  {
    title: 'Canvas',
    shortcuts: [
      { keys: 'Ctrl+Scroll', desc: 'Zoom in/out' },
      { keys: 'Arrow Keys', desc: 'Move element 1px' },
      { keys: 'Shift+Arrow Keys', desc: 'Move element 10px' },
      { keys: 'Escape', desc: 'Deselect / Close menu' },
    ],
  },
  {
    title: 'Selection',
    shortcuts: [
      { keys: 'Click', desc: 'Select element' },
      { keys: 'Shift+Click', desc: 'Multi-select / toggle' },
      { keys: 'Click background', desc: 'Deselect all' },
    ],
  },
  {
    title: 'General',
    shortcuts: [
      { keys: '?', desc: 'Toggle this cheat sheet' },
    ],
  },
];

interface Props {
  onClose: () => void;
}

export const KeyboardShortcutsModal: React.FC<Props> = ({ onClose }) => {
  return (
    <>
      <div className="fixed inset-0 bg-black/30 z-[9998]" onClick={onClose} />
      <div className="fixed inset-0 flex items-center justify-center z-[9999] pointer-events-none">
        <div
          className="bg-white rounded-xl shadow-2xl border border-slate-200 w-[440px] max-h-[80vh] pointer-events-auto overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Keyboard size={16} className="text-slate-500" />
              <h2 className="text-sm font-semibold text-slate-700">Keyboard Shortcuts</h2>
            </div>
            <button
              onClick={onClose}
              className="w-6 h-6 flex items-center justify-center rounded hover:bg-slate-100 text-slate-400"
            >
              <X size={14} />
            </button>
          </div>

          {/* Shortcuts */}
          <div className="p-4 space-y-4">
            {GROUPS.map((group) => (
              <div key={group.title}>
                <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  {group.title}
                </h3>
                <div className="space-y-1">
                  {group.shortcuts.map((sc) => (
                    <div
                      key={sc.keys}
                      className="flex items-center justify-between py-1"
                    >
                      <span className="text-xs text-slate-600">{sc.desc}</span>
                      <kbd className="text-[11px] font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded border border-slate-200">
                        {sc.keys}
                      </kbd>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Footer */}
          <div className="px-5 py-3 border-t border-slate-100 bg-slate-50 rounded-b-xl">
            <p className="text-[11px] text-slate-400 text-center">
              Press <kbd className="font-mono bg-white px-1 py-0.5 rounded border border-slate-200">?</kbd> to toggle
            </p>
          </div>
        </div>
      </div>
    </>
  );
};
