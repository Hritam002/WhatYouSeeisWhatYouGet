import React, { useState, useCallback, useEffect } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core';
import { Toolbar } from '@/components/toolbar/Toolbar';
import { Canvas } from '@/components/canvas/Canvas';
import { ComponentLibrary } from '@/components/library/ComponentLibrary';
import { PropertyInspector } from '@/components/inspector/PropertyInspector';
import { LayerPanel } from '@/components/layer-panel/LayerPanel';
import { ProjectDashboard } from '@/components/dashboard/ProjectDashboard';
import { useEditorStore } from '@/store/editorStore';
import { useProjectStore } from '@/store/projectStore';
import { createDefaultNode } from '@/utils/defaults';
import type { EditorNode } from '@/types/editor';
import { Layers, PanelRightOpen, PanelLeftOpen } from 'lucide-react';

import { ErrorBoundary } from '@/components/ErrorBoundary';
import { ToastContainer } from '@/components/ToastContainer';
import { KeyboardShortcutsModal } from '@/components/KeyboardShortcutsModal';
import { useToastStore } from '@/hooks/useToast';

export const App: React.FC = () => {
  const view = useProjectStore(s => s.view);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const addToast = useToastStore(s => s.addToast);

  // ? key handler for shortcuts modal (works everywhere)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
        e.preventDefault();
        setShowShortcuts(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <ErrorBoundary>
      <ToastContainer />
      {showShortcuts && <KeyboardShortcutsModal onClose={() => setShowShortcuts(false)} />}
      {view === 'dashboard' ? <ProjectDashboard /> : <EditorView />}
    </ErrorBoundary>
  );
};

const EditorView: React.FC = () => {
  const [showLibrary, setShowLibrary] = useState(true);
  const [showInspector, setShowInspector] = useState(true);
  const [showLayers, setShowLayers] = useState(false);
  const [activeDragId, setActiveDragId] = useState<string | null>(null);

  const setDragging = useEditorStore(s => s.setDragging);
  const pageTree = useEditorStore(s => s.pageTree);
  const pageSettings = useEditorStore(s => s.pageSettings);
  const saveCurrentProject = useProjectStore(s => s.saveCurrentProject);
  const setSaveStatus = useProjectStore(s => s.setSaveStatus);

  // Autosave - every 30 seconds with debounce
  useEffect(() => {
    const interval = setInterval(() => {
      const editorState = useEditorStore.getState();
      const projectState = useProjectStore.getState();
      if (projectState.currentProjectId && projectState.saveStatus === 'unsaved') {
        saveCurrentProject(editorState.pageTree, editorState.pageSettings);
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [saveCurrentProject]);

  // Save on Ctrl+S with toast
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        const editorState = useEditorStore.getState();
        const projectState = useProjectStore.getState();
        if (projectState.currentProjectId) {
          saveCurrentProject(editorState.pageTree, editorState.pageSettings);
          const name = projectState.currentProject?.meta.name || 'project';
          useToastStore.getState().addToast(`"${name}" saved`, 'success');
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [saveCurrentProject]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  const handleDragStart = useCallback((event: DragStartEvent) => {
    setDragging(true);
    setActiveDragId(event.active.id as string);
  }, [setDragging]);

  // Helper to find a node in the tree
  const findTreeNode = useCallback((tree: EditorNode, id: string): EditorNode | null => {
    if (tree.id === id) return tree;
    for (const child of tree.children) {
      const found = findTreeNode(child, id);
      if (found) return found;
    }
    return null;
  }, []);

  // Helper to find parent of a node
  const findTreeParent = useCallback((tree: EditorNode, id: string): { parent: EditorNode; index: number } | null => {
    for (let i = 0; i < tree.children.length; i++) {
      if (tree.children[i].id === id) return { parent: tree, index: i };
      const found = findTreeParent(tree.children[i], id);
      if (found) return found;
    }
    return null;
  }, []);

  // Check if targetId is a descendant of ancestorId (to prevent self-nesting)
  const isDescendant = useCallback((tree: EditorNode, ancestorId: string, targetId: string): boolean => {
    // First find the ancestor node in the tree
    const ancestor = findTreeNode(tree, ancestorId);
    if (!ancestor) return false;
    // Then search within that ancestor's subtree for targetId
    function search(node: EditorNode): boolean {
      if (node.id === targetId) return true;
      for (const child of node.children) {
        if (search(child)) return true;
      }
      return false;
    }
    return search(ancestor);
  }, [findTreeNode]);

  const handleDragEnd = useCallback((event: DragEndEvent) => {
    setDragging(false);
    setActiveDragId(null);
    const { active, over } = event;
    if (!active || !over) return;

    const activeData = active.data.current;
    if (!activeData) return;

    const editorState = useEditorStore.getState();
    const pageTree = editorState.pageTree;
    const reorderChildren = editorState.reorderChildren;
    const moveElement = editorState.moveElement;
    const addElement = editorState.addElement;

    if (activeData.type === 'component') {
      // Library component being dropped onto canvas
      const findContainerId = (id: string): string | null => {
        function findNode(node: typeof pageTree): string | null {
          if (node.id === id && node.type === 'Container') return id;
          for (const child of node.children) {
            const found = findNode(child);
            if (found) return found;
          }
          return null;
        }
        return id === 'canvas-drop-zone' ? pageTree.id : findNode(pageTree);
      };

      const targetParentId = findContainerId(over.id as string) || pageTree.id;
      const newNode = createDefaultNode(activeData.componentType as string);
      addElement(targetParentId, newNode);
      
      setSaveStatus('unsaved');
    } else if (activeData.type === 'canvas-element' || !activeData.type) {
      // Existing canvas element being reordered or reparented
      if (over.id === 'canvas-drop-zone') return;

      const draggedId = active.id as string;

      // Prevent dropping into self or descendants
      if (isDescendant(pageTree, draggedId, over.id as string)) return;

      const activeParent = findTreeParent(pageTree, draggedId);
      const overIsContainer = findTreeNode(pageTree, over.id as string)?.type === 'Container';

      if (!activeParent) return;

      if (overIsContainer) {
        // Moving into a container
        const overNode = findTreeNode(pageTree, over.id as string);
        if (overNode && overNode.id !== activeParent.parent.id) {
          moveElement(draggedId, over.id as string, overNode.children.length);
          setSaveStatus('unsaved');
        }
      } else {
        // Reorder within the same parent
        const overParent = findTreeParent(pageTree, over.id as string);
        if (overParent && overParent.parent.id === activeParent.parent.id) {
          if (activeParent.index !== overParent.index) {
            reorderChildren(activeParent.parent.id, activeParent.index, overParent.index);
            setSaveStatus('unsaved');
          }
        } else if (overParent) {
          // Cross-parent move
          moveElement(draggedId, overParent.parent.id, overParent.index);
          setSaveStatus('unsaved');
        }
      }
    }
  }, [setDragging, createDefaultNode, setSaveStatus, findTreeNode, findTreeParent, isDescendant]);

  return (
    <div className="h-screen w-screen flex flex-col bg-slate-50 overflow-hidden">
      <Toolbar />

      <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="flex flex-1 overflow-hidden">
          {/* Left sidebar */}
          <div className={`${showLibrary ? 'w-[280px]' : 'w-0'} transition-all duration-200 overflow-hidden flex-shrink-0 border-r border-slate-200`}>
            {showLibrary && (
              <div className="h-full flex">
                <div className="flex-1 min-w-0">
                  <ComponentLibrary />
                </div>
                <button
                  onClick={() => setShowLayers(!showLayers)}
                  className="w-6 flex items-center justify-center border-l border-slate-200 hover:bg-slate-50 text-slate-400"
                  title={showLayers ? 'Hide Layers' : 'Show Layers'}
                >
                  <Layers size={14} />
                </button>
              </div>
            )}
          </div>

          {!showLibrary && (
            <button
              onClick={() => setShowLibrary(true)}
              className="w-6 flex items-center justify-center border-r border-slate-200 hover:bg-slate-50 text-slate-400 flex-shrink-0"
              title="Show Component Library"
            >
              <PanelLeftOpen size={14} />
            </button>
          )}

          {showLayers && showLibrary && (
            <div className="w-56 border-r border-slate-200 flex-shrink-0">
              <LayerPanel />
            </div>
          )}

          <Canvas />

          {!showInspector && (
            <button
              onClick={() => setShowInspector(true)}
              className="w-6 flex items-center justify-center border-l border-slate-200 hover:bg-slate-50 text-slate-400 flex-shrink-0"
              title="Show Property Inspector"
            >
              <PanelRightOpen size={14} />
            </button>
          )}

          <div className={`${showInspector ? 'w-[300px]' : 'w-0'} transition-all duration-200 overflow-hidden flex-shrink-0 border-l border-slate-200`}>
            {showInspector && <PropertyInspector />}
          </div>
        </div>

        <DragOverlay>
          {activeDragId && activeDragId.startsWith('library-') ? (
            <div className="opacity-80 bg-white border-2 border-blue-500 rounded-lg shadow-lg px-3 py-2 text-sm text-slate-700 font-medium">
              Add component...
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
};
