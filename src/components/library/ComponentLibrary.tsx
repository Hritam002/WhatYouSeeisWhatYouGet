import React, { useState } from 'react';
import { useDraggable } from '@dnd-kit/core';
import { ComponentRegistry } from '@/registry/ComponentRegistry';
import type { ComponentCategory } from '@/types/component';
import { Search, Type, Layout, Square, Image, MousePointer, ChevronDown, ChevronRight } from 'lucide-react';

const categoryLabels: Record<ComponentCategory, string> = {
  layout: 'Layout',
  typography: 'Typography',
  media: 'Media',
  forms: 'Forms',
  navigation: 'Navigation',
  composite: 'Composite',
};

const categoryIcons: Record<ComponentCategory, React.ReactNode> = {
  layout: <Layout size={14} />,
  typography: <Type size={14} />,
  media: <Image size={14} />,
  forms: <Square size={14} />,
  navigation: <Layout size={14} />,
  composite: <Layout size={14} />,
};

const iconMap: Record<string, React.ReactNode> = {
  Type: <Type size={14} />,
  Layout: <Layout size={14} />,
  Square: <Square size={14} />,
  Image: <Image size={14} />,
  MousePointer: <MousePointer size={14} />,
};

const DraggableTile: React.FC<{ component: typeof ComponentRegistry[string] }> = ({ component }) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `library-${component.type}`,
    data: {
      type: 'component',
      componentType: component.type,
    },
  });

  const style: React.CSSProperties = {
    transform: transform ? `translate(${transform.x}px, ${transform.y}px)` : undefined,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      style={style}
      className="flex items-center gap-2.5 px-3 py-2.5 bg-white border border-slate-200 rounded-lg cursor-grab active:cursor-grabbing hover:border-blue-300 hover:shadow-sm transition-all select-none"
    >
      <div className="w-7 h-7 flex items-center justify-center bg-slate-100 rounded text-slate-500">
        {iconMap[component.icon] || <Type size={14} />}
      </div>
      <span className="text-sm font-medium text-slate-700">{component.label}</span>
    </div>
  );
};

interface CategoryGroupProps {
  category: ComponentCategory;
  isExpanded: boolean;
  onToggle: () => void;
}

const CategoryGroup: React.FC<CategoryGroupProps> = ({ category, isExpanded, onToggle }) => {
  const components = Object.values(ComponentRegistry).filter(c => c.category === category);
  if (components.length === 0) return null;

  return (
    <div>
      <button
        onClick={onToggle}
        className="flex items-center gap-1.5 w-full px-1 py-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wider hover:text-slate-700"
      >
        {isExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
        {categoryIcons[category]}
        {categoryLabels[category]}
        <span className="ml-auto text-xs text-slate-400 font-normal normal-case">
          {components.length}
        </span>
      </button>
      {isExpanded && (
        <div className="flex flex-col gap-1.5 mt-1 mb-3">
          {components.map((comp) => (
            <DraggableTile key={comp.type} component={comp} />
          ))}
        </div>
      )}
    </div>
  );
};

export const ComponentLibrary: React.FC = () => {
  const [search, setSearch] = useState('');
  const [expandedCategories, setExpandedCategories] = useState<Set<ComponentCategory>>(
    new Set(['layout', 'typography', 'media', 'forms'])
  );

  const categories = Object.keys(categoryLabels) as ComponentCategory[];

  const toggleCategory = (cat: ComponentCategory) => {
    setExpandedCategories(prev => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  };

  // Filter components by search
  const filteredComponents = Object.values(ComponentRegistry).filter(c =>
    c.label.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="h-full flex flex-col bg-white border-r border-slate-200">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-100">
        <h2 className="text-sm font-semibold text-slate-700">Components</h2>
      </div>

      {/* Search */}
      <div className="px-3 py-2">
        <div className="relative">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search components..."
            className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-400 focus:border-blue-400"
          />
        </div>
      </div>

      {/* Component list */}
      <div className="flex-1 overflow-y-auto px-3 pb-4 editor-scrollbar">
        {search ? (
          <div className="flex flex-col gap-1.5 mt-2">
            {filteredComponents.map((comp) => (
              <DraggableTile key={comp.type} component={comp} />
            ))}
            {filteredComponents.length === 0 && (
              <p className="text-xs text-slate-400 text-center py-4">
                No components found
              </p>
            )}
          </div>
        ) : (
          categories.map(cat => (
            <CategoryGroup
              key={cat}
              category={cat}
              isExpanded={expandedCategories.has(cat)}
              onToggle={() => toggleCategory(cat)}
            />
          ))
        )}
      </div>
    </div>
  );
};
