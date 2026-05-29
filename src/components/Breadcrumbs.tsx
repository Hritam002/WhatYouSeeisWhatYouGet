import React from 'react';
import { useEditorStore } from '@/store/editorStore';
import { ChevronRight } from 'lucide-react';

export const Breadcrumbs: React.FC = () => {
  const selectedIds = useEditorStore(s => s.selectedIds);
  const pageTree = useEditorStore(s => s.pageTree);
  const selectElement = useEditorStore(s => s.selectElement);

  if (selectedIds.length === 0) return null;

  // Build the breadcrumb path from root to the first selected element
  const buildPath = (): { id: string; type: string; isLast: boolean }[] => {
    const targetId = selectedIds[0];
    const path: { id: string; type: string }[] = [];

    function walk(node: typeof pageTree): boolean {
      if (node.id === targetId) {
        path.push({ id: node.id, type: node.type });
        return true;
      }
      for (const child of node.children) {
        if (walk(child)) {
          path.push({ id: node.id, type: node.type });
          return true;
        }
      }
      return false;
    }

    walk(pageTree);
    path.reverse();

    return path.map((item, i) => ({
      ...item,
      isLast: i === path.length - 1,
    }));
  };

  const path = buildPath();
  if (path.length === 0) return null;

  return (
    <div className="flex items-center gap-1 px-3 py-1.5 bg-white border-t border-slate-200">
      {path.map((item) => (
        <React.Fragment key={item.id}>
          <button
            onClick={() => selectElement(item.id)}
            className={`text-[11px] px-1.5 py-0.5 rounded transition-colors ${
              item.isLast
                ? 'text-blue-600 font-medium bg-blue-50'
                : 'text-slate-500 hover:text-slate-700 hover:bg-slate-100'
            }`}
          >
            {item.type}
          </button>
          {!item.isLast && (
            <ChevronRight size={10} className="text-slate-300 flex-shrink-0" />
          )}
        </React.Fragment>
      ))}
    </div>
  );
};
