import React, { useCallback, useEffect, useRef } from 'react';
import { useEditorStore } from '@/store/editorStore';
import { Copy, Trash2, BringToFront, SendToBack, ClipboardCopy, ClipboardPaste } from 'lucide-react';

interface ContextMenuProps {
  nodeId: string;
  x: number;
  y: number;
  onClose: () => void;
}

// Store copied styles globally so they persist across menu open/close
let globalCopiedStyles: Record<string, string | number> | null = null;

// Allow clearing global styles (called when loading a new project)
export const clearGlobalCopiedStyles = (): void => {
  globalCopiedStyles = null;
};

export const ContextMenu: React.FC<ContextMenuProps> = ({ nodeId, x, y, onClose }) => {
  const menuRef = useRef<HTMLDivElement>(null);
  const duplicateElement = useEditorStore(s => s.duplicateElement);
  const deleteElement = useEditorStore(s => s.deleteElement);
  const reorderChildren = useEditorStore(s => s.reorderChildren);
  const pageTree = useEditorStore(s => s.pageTree);
  const clipboard = useEditorStore(s => s.clipboard);
  const updateNodeStyles = useEditorStore(s => s.updateNodeStyles);

  // Close on click outside
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [onClose]);

  // Close on Escape
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [onClose]);

  // Find parent info for move operations
  const findParentInfo = useCallback((tree: typeof pageTree, id: string): { parent: typeof pageTree; index: number } | null => {
    for (let i = 0; i < tree.children.length; i++) {
      if (tree.children[i].id === id) return { parent: tree, index: i };
      const found = findParentInfo(tree.children[i], id);
      if (found) return found;
    }
    return null;
  }, []);

  const findNode = useCallback((tree: typeof pageTree, id: string): typeof pageTree | null => {
    if (tree.id === id) return tree;
    for (const child of tree.children) {
      const found = findNode(child, id);
      if (found) return found;
    }
    return null;
  }, []);

  const handleDuplicate = useCallback(() => {
    duplicateElement(nodeId);
    onClose();
  }, [nodeId, duplicateElement, onClose]);

  const handleDelete = useCallback(() => {
    deleteElement(nodeId);
    onClose();
  }, [nodeId, deleteElement, onClose]);

  const handleMoveToFront = useCallback(() => {
    const parentInfo = findParentInfo(pageTree, nodeId);
    if (parentInfo) {
      const lastIndex = parentInfo.parent.children.length - 1;
      if (parentInfo.index !== lastIndex) {
        reorderChildren(parentInfo.parent.id, parentInfo.index, lastIndex);
      }
    }
    onClose();
  }, [pageTree, nodeId, findParentInfo, reorderChildren, onClose]);

  const handleMoveToBack = useCallback(() => {
    const parentInfo = findParentInfo(pageTree, nodeId);
    if (parentInfo && parentInfo.index !== 0) {
      reorderChildren(parentInfo.parent.id, parentInfo.index, 0);
    }
    onClose();
  }, [pageTree, nodeId, findParentInfo, reorderChildren, onClose]);

  const handleCopyStyles = useCallback(() => {
    const node = findNode(pageTree, nodeId);
    if (node) {
      globalCopiedStyles = { ...node.styles };
    }
    onClose();
  }, [pageTree, nodeId, findNode, onClose]);

  const handlePasteStyles = useCallback(() => {
    if (globalCopiedStyles) {
      updateNodeStyles(nodeId, globalCopiedStyles);
    } else if (clipboard) {
      updateNodeStyles(nodeId, clipboard.styles);
    }
    onClose();
  }, [nodeId, clipboard, updateNodeStyles, onClose]);

  const hasCopiedStyles = globalCopiedStyles !== null || clipboard !== null;

  // Adjust position to stay within viewport
  const adjustedX = Math.min(x, window.innerWidth - 180);
  const adjustedY = Math.min(y, window.innerHeight - 240);

  return (
    <div
      ref={menuRef}
      className="fixed z-50 bg-white border border-slate-200 rounded-lg shadow-xl py-1 min-w-[160px]"
      style={{ left: adjustedX, top: adjustedY }}
    >
      <button
        onClick={handleDuplicate}
        className="w-full px-3 py-2 text-xs text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2"
      >
        <Copy size={12} />
        Duplicate
      </button>
      <button
        onClick={handleDelete}
        className="w-full px-3 py-2 text-xs text-left text-red-600 hover:bg-red-50 flex items-center gap-2"
      >
        <Trash2 size={12} />
        Delete
      </button>
      <div className="h-px bg-slate-100 my-1" />
      <button
        onClick={handleMoveToFront}
        className="w-full px-3 py-2 text-xs text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2"
      >
        <BringToFront size={12} />
        Move to Front
      </button>
      <button
        onClick={handleMoveToBack}
        className="w-full px-3 py-2 text-xs text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2"
      >
        <SendToBack size={12} />
        Move to Back
      </button>
      <div className="h-px bg-slate-100 my-1" />
      <button
        onClick={handleCopyStyles}
        className="w-full px-3 py-2 text-xs text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2"
      >
        <ClipboardCopy size={12} />
        Copy Styles
      </button>
      <button
        onClick={handlePasteStyles}
        disabled={!hasCopiedStyles}
        className="w-full px-3 py-2 text-xs text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
      >
        <ClipboardPaste size={12} />
        Paste Styles
      </button>
    </div>
  );
};
