import React, { useCallback, useRef, useEffect } from 'react';
import { useDroppable } from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { useEditorStore } from '@/store/editorStore';
import { BREAKPOINT_WIDTHS } from '@/types/editor';
import { CanvasElement } from './CanvasElement';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { MousePointer2 } from 'lucide-react';

const CanvasDropZone: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { setNodeRef, isOver } = useDroppable({ id: 'canvas-drop-zone' });
  return (
    <div
      ref={setNodeRef}
      style={{
        minHeight: '100%',
        transition: 'background-color 0.15s, outline-color 0.15s',
      }}
      className={isOver ? 'drop-target-active' : ''}
    >
      {children}
    </div>
  );
};

const DEVICE_FRAME = {
  tablet: {
    width: 768,
    framePadding: 40,
    frameWidth: 808, // 768 + 2*20 padding
    borderRadius: 24,
    label: 'Tablet',
  },
  mobile: {
    width: 375,
    framePadding: 20,
    frameWidth: 415, // 375 + 2*20 padding
    borderRadius: 32,
    label: 'Phone',
  },
};

export const Canvas: React.FC = () => {
  const pageTree = useEditorStore(s => s.pageTree);
  const breakpoint = useEditorStore(s => s.breakpoint);
  const zoom = useEditorStore(s => s.zoom);
  const panOffset = useEditorStore(s => s.panOffset);
  const setZoom = useEditorStore(s => s.setZoom);
  const deselectAll = useEditorStore(s => s.deselectAll);
  const isDragging = useEditorStore(s => s.isDragging);

  const canvasRef = useRef<HTMLDivElement>(null);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -5 : 5;
      setZoom(zoom + delta);
    }
  }, [zoom, setZoom]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.target === canvasRef.current || (e.target as HTMLElement).closest('.canvas-background')) {
      deselectAll();
    }
  }, [deselectAll]);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      deselectAll();
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
      e.preventDefault();
      if (e.shiftKey) {
        useEditorStore.getState().redo();
      } else {
        useEditorStore.getState().undo();
      }
    }
  }, [deselectAll]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const collectIds = (node: typeof pageTree): string[] => {
    const ids = [node.id];
    for (const child of node.children) {
      ids.push(...collectIds(child));
    }
    return ids;
  };

  const allIds = collectIds(pageTree);
  const canvasWidth = BREAKPOINT_WIDTHS[breakpoint] || BREAKPOINT_WIDTHS.desktop;

  return (
    <div
      ref={canvasRef}
      className="flex-1 relative overflow-hidden bg-slate-100 canvas-grid"
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      style={{ cursor: isDragging ? 'grabbing' : 'default' }}
    >
      {/* Empty state */}
      {pageTree.children.length <= 1 && pageTree.children[0]?.children.length === 0 && (
        <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
          <div className="bg-white/90 backdrop-blur rounded-xl border border-slate-200 shadow-lg p-8 text-center max-w-sm">
            <div className="w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <MousePointer2 size={28} className="text-blue-500" />
            </div>
            <h3 className="text-base font-semibold text-slate-700 mb-2">Your canvas is empty</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Drag components from the library panel on the left to start building your page.
            </p>
          </div>
        </div>
      )}
      {/* Zoom controls */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-white rounded-lg shadow-md border border-slate-200 px-3 py-1.5">
        <button
          onClick={() => setZoom(zoom - 10)}
          className="text-slate-500 hover:text-slate-700 w-6 h-6 flex items-center justify-center text-sm font-medium"
          title="Zoom out"
        >
          −
        </button>
        <span className="text-xs font-medium text-slate-600 min-w-[40px] text-center">
          {zoom}%
        </span>
        <button
          onClick={() => setZoom(zoom + 10)}
          className="text-slate-500 hover:text-slate-700 w-6 h-6 flex items-center justify-center text-sm font-medium"
          title="Zoom in"
        >
          +
        </button>
        <div className="w-px h-4 bg-slate-200 mx-1" />
        <button
          onClick={() => useEditorStore.getState().fitToPage()}
          className="text-xs text-slate-500 hover:text-slate-700 font-medium"
          title="Fit to page"
        >
          Fit
        </button>
      </div>

      {/* Breadcrumbs at bottom */}
      <div className="absolute bottom-0 left-0 right-0 z-10">
        <Breadcrumbs />
      </div>

      {/* Canvas viewport */}
      <div
        className="flex items-start justify-center min-h-full p-8 transition-all"
        style={{
          transform: `translate(${panOffset.x}px, ${panOffset.y}px)`,
        }}
      >
        <SortableContext items={allIds} strategy={verticalListSortingStrategy}>
          <CanvasDropZone>
            {breakpoint !== 'desktop' ? (
              <div className="flex flex-col items-center gap-2">
                {/* Device label */}
                <div className="text-xs text-slate-400 font-medium">
                  {DEVICE_FRAME[breakpoint].label} — {canvasWidth}px
                </div>
                {/* Device frame */}
                <div
                  className="bg-white shadow-xl border border-slate-300"
                  style={{
                    width: DEVICE_FRAME[breakpoint].frameWidth,
                    borderRadius: DEVICE_FRAME[breakpoint].borderRadius,
                    padding: DEVICE_FRAME[breakpoint].framePadding,
                    transform: `scale(${zoom / 100})`,
                    transformOrigin: 'top center',
                    transition: 'all 0.2s',
                  }}
                >
                  {/* Notch for mobile */}
                  {breakpoint === 'mobile' && (
                    <div className="flex justify-center mb-2">
                      <div className="w-20 h-1.5 bg-slate-800 rounded-full" />
                    </div>
                  )}
                  <div
                    className="bg-white mx-auto overflow-hidden"
                    style={{
                      width: canvasWidth,
                      minHeight: 600,
                    }}
                    onClick={(e) => {
                      if (e.target === e.currentTarget) deselectAll();
                    }}
                  >
                    <CanvasElement node={pageTree} depth={0} />
                  </div>
                  {/* Home indicator for mobile */}
                  {breakpoint === 'mobile' && (
                    <div className="flex justify-center mt-2">
                      <div className="w-24 h-1 bg-slate-300 rounded-full" />
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div
                className="bg-white shadow-lg mx-auto canvas-background"
                style={{
                  width: canvasWidth,
                  minHeight: 600,
                  transform: `scale(${zoom / 100})`,
                  transformOrigin: 'top center',
                  transition: 'box-shadow 0.2s',
                }}
                onClick={(e) => {
                  if (e.target === e.currentTarget) deselectAll();
                }}
              >
                <CanvasElement node={pageTree} depth={0} />
              </div>
            )}
          </CanvasDropZone>
        </SortableContext>
      </div>
    </div>
  );
};
