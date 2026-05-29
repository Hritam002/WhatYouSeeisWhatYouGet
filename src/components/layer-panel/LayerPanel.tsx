import React, { useState, useCallback } from 'react';
import { useEditorStore } from '@/store/editorStore';
import { ComponentRegistry } from '@/registry/ComponentRegistry';
import type { EditorNode } from '@/types/editor';
import { Layers, ChevronDown, ChevronRight, Lock, Unlock, Search } from 'lucide-react';

interface LayerItemProps {
  node: EditorNode;
  depth: number;
  selectedIds: string[];
  onSelect: (id: string) => void;
  searchQuery: string;
}

const matchesSearch = (node: EditorNode, query: string): boolean => {
  if (!query) return true;
  const q = query.toLowerCase();
  const def = ComponentRegistry[node.type];
  const label = def?.label || node.type;
  return label.toLowerCase().includes(q) || node.type.toLowerCase().includes(q);
};

const hasMatchingDescendant = (node: EditorNode, query: string): boolean => {
  if (matchesSearch(node, query)) return true;
  return node.children.some(child => hasMatchingDescendant(child, query));
};

const LayerItem: React.FC<LayerItemProps> = ({ node, depth, selectedIds, onSelect, searchQuery }) => {
  const [expanded, setExpanded] = useState(true);
  const isSelected = selectedIds.includes(node.id);
  const isLocked = node.locked === true;
  const def = ComponentRegistry[node.type];
  const hasChildren = node.children.length > 0;
  const lockElement = useEditorStore(s => s.lockElement);

  // Filter children by search
  const visibleChildren = searchQuery
    ? node.children.filter(child => hasMatchingDescendant(child, searchQuery))
    : node.children;

  const autoExpand = searchQuery && node.children.length !== visibleChildren.length;

  // Don't render if not matching search and no children match
  if (searchQuery && !hasMatchingDescendant(node, searchQuery) && !matchesSearch(node, searchQuery)) {
    return null;
  }

  return (
    <div>
      <div
        className={`flex items-center gap-1 px-2 py-1.5 rounded text-xs transition-colors group ${
          isSelected
            ? 'bg-blue-50 text-blue-700'
            : 'hover:bg-slate-50 text-slate-600'
        }`}
        style={{ paddingLeft: `${8 + depth * 16}px` }}
      >
        {/* Expand/Collapse */}
        {hasChildren ? (
          <button
            onClick={(e) => { e.stopPropagation(); setExpanded(!expanded); }}
            className="text-slate-400 hover:text-slate-600 flex-shrink-0"
          >
            {expanded || autoExpand ? <ChevronDown size={10} /> : <ChevronRight size={10} />}
          </button>
        ) : (
          <div className="w-3.5 flex-shrink-0" />
        )}

        {/* Type icon */}
        <span
          className={`text-slate-400 font-medium w-4 text-center flex-shrink-0 ${isLocked ? 'text-amber-400' : ''}`}
          onClick={() => onSelect(node.id)}
        >
          {def ? def.label[0] : '?'}
        </span>

        {/* Name */}
        <span
          className={`truncate flex-1 cursor-pointer ${isLocked ? 'text-amber-600' : ''}`}
          onClick={() => onSelect(node.id)}
        >
          {def?.label || node.type}
        </span>

        {/* Lock toggle */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            lockElement(node.id, !isLocked);
          }}
          className={`opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 ${
            isLocked ? 'text-amber-500 opacity-100' : 'text-slate-300 hover:text-slate-500'
          }`}
          title={isLocked ? 'Unlock element' : 'Lock element'}
        >
          {isLocked ? <Lock size={10} /> : <Unlock size={10} />}
        </button>
      </div>
      {hasChildren && (expanded || autoExpand) && (
        <div>
          {visibleChildren.map((child) => (
            <LayerItem
              key={child.id}
              node={child}
              depth={depth + 1}
              selectedIds={selectedIds}
              onSelect={onSelect}
              searchQuery={searchQuery}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const LayerPanel: React.FC = () => {
  const pageTree = useEditorStore(s => s.pageTree);
  const selectedIds = useEditorStore(s => s.selectedIds);
  const selectElement = useEditorStore(s => s.selectElement);
  const [searchQuery, setSearchQuery] = useState('');

  return (
    <div className="h-full flex flex-col bg-white">
      <div className="px-4 py-3 border-b border-slate-100 space-y-2">
        <h2 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
          <Layers size={14} />
          Layers
        </h2>
        {/* Search */}
        <div className="relative">
          <Search size={12} className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search layers..."
            className="w-full pl-7 pr-2 py-1 text-xs border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-400 focus:border-blue-400"
          />
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-2 editor-scrollbar">
        <LayerItem
          node={pageTree}
          depth={0}
          selectedIds={selectedIds}
          onSelect={selectElement}
          searchQuery={searchQuery}
        />
      </div>
    </div>
  );
};
