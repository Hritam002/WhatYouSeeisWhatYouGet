import React, { useCallback, useRef, useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { EditorNode } from '@/types/editor';
import { useEditorStore } from '@/store/editorStore';
import { CanvasElementInner } from './CanvasElementInner';
import { RichTextEditor } from './RichTextEditor';
import { ResizeHandles } from './ResizeHandles';
import { ContextMenu } from './ContextMenu';

interface CanvasElementProps {
  node: EditorNode;
  depth?: number;
}

export const CanvasElement: React.FC<CanvasElementProps> = ({ node, depth = 0 }) => {
  const selectedIds = useEditorStore(s => s.selectedIds);
  const hoveredId = useEditorStore(s => s.hoveredId);
  const selectElement = useEditorStore(s => s.selectElement);
  const deselectAll = useEditorStore(s => s.deselectAll);
  const setHoveredId = useEditorStore(s => s.setHoveredId);
  const deleteElement = useEditorStore(s => s.deleteElement);
  const duplicateElement = useEditorStore(s => s.duplicateElement);
  const setDragging = useEditorStore(s => s.setDragging);
  const moveElementByDelta = useEditorStore(s => s.moveElementByDelta);

  const isSelected = selectedIds.includes(node.id);
  const isHovered = hoveredId === node.id;
  const isLocked = node.locked === true;

  // Context menu state
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);

  // Ref for resize operations
  const elementRef = useRef<HTMLDivElement>(null);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: node.id,
    data: { type: 'canvas-element', node },
    disabled: (node.type === 'Container' && depth === 0) || isLocked, // Don't drag root or locked elements
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : isLocked ? 0.85 : 1,
    position: 'relative',
    cursor: node.type === 'Container' && depth === 0 ? 'default' : isLocked ? 'not-allowed' : 'grab',
  };

  const handleClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (e.shiftKey) {
      selectElement(node.id, true);
    } else {
      selectElement(node.id);
    }
  }, [node.id, selectElement]);

  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    selectElement(node.id);
    setContextMenu({ x: e.clientX, y: e.clientY });
  }, [node.id, selectElement]);

  const editingNodeId = useEditorStore(s => s.editingNodeId);
  const setEditingNode = useEditorStore(s => s.setEditingNode);
  const updateNodeProps = useEditorStore(s => s.updateNodeProps);

  const handleDoubleClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (node.type === 'Text') {
      setEditingNode(node.id);
    }
  }, [node.id, setEditingNode]);

  const handleRTESave = useCallback((html: string) => {
    updateNodeProps(node.id, { content: html });
  }, [node.id, updateNodeProps]);

  const handleRTEClose = useCallback(() => {
    setEditingNode(null);
  }, [setEditingNode]);

  const isEditing = editingNodeId === node.id;

  const handleMouseEnter = useCallback(() => {
    setHoveredId(node.id);
  }, [node.id, setHoveredId]);

  const handleMouseLeave = useCallback(() => {
    setHoveredId(null);
  }, [setHoveredId]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (isLocked) return;
    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.stopPropagation();
      if (selectedIds.length > 1) {
        useEditorStore.getState().deleteSelectedElements();
      } else {
        deleteElement(node.id);
      }
    } else if (e.key === 'c' && (e.ctrlKey || e.metaKey) && !isEditing) {
      e.stopPropagation();
      useEditorStore.getState().copyElement(node.id);
    } else if (e.key === 'v' && (e.ctrlKey || e.metaKey) && !isEditing) {
      e.stopPropagation();
      useEditorStore.getState().pasteElement();
    } else if (e.key === 'd' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      duplicateElement(node.id);
    } else if (e.key.startsWith('Arrow')) {
      e.preventDefault();
      e.stopPropagation();
      const shift = e.shiftKey ? 10 : 1;
      const dx = e.key === 'ArrowLeft' ? -shift : e.key === 'ArrowRight' ? shift : 0;
      const dy = e.key === 'ArrowUp' ? -shift : e.key === 'ArrowDown' ? shift : 0;
      if (dx !== 0 || dy !== 0) {
        if (selectedIds.length > 1) {
          useEditorStore.getState().moveSelectedElementsByDelta(dx, dy);
        } else {
          moveElementByDelta(node.id, dx, dy);
        }
      }
    }
  }, [node.id, deleteElement, duplicateElement, moveElementByDelta, isLocked, selectedIds, isEditing]);

  const selectionBorder = isSelected ? (isLocked ? '2px solid #f59e0b' : '2px solid #3b82f6') : undefined;
  const hoverBorder = !isSelected && isHovered ? '1px dashed #93c5fd' : undefined;

  const isRoot = node.type === 'Container' && depth === 0;

  // Merge refs: we need both the sortable ref and the resize ref
  const setMergedRef = useCallback((el: HTMLDivElement | null) => {
    (elementRef as React.MutableRefObject<HTMLDivElement | null>).current = el;
    if (!isRoot && !isEditing) {
      (setNodeRef as (el: HTMLDivElement | null) => void)(el);
    }
  }, [isRoot, isEditing, setNodeRef]);

  return (
    <div
      ref={setMergedRef}
      {...(isRoot || isEditing || isLocked ? {} : attributes)}
      {...(isRoot || isEditing || isLocked ? {} : listeners)}
      style={{
        ...style,
        outline: isEditing ? '2px solid #3b82f6' : (selectionBorder || hoverBorder),
        outlineOffset: isSelected ? '1px' : '0px',
      }}
      onClick={isLocked ? undefined : handleClick}
      onDoubleClick={isLocked ? undefined : handleDoubleClick}
      onContextMenu={isLocked ? undefined : handleContextMenu}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onKeyDown={handleKeyDown}
      tabIndex={isSelected ? 0 : -1}
      className="relative"
    >
      {isEditing ? (
        <RichTextEditor
          nodeId={node.id}
          initialContent={String(node.props.content || '')}
          onSave={handleRTESave}
          onClose={handleRTEClose}
        />
      ) : (
        <CanvasElementInner node={node} depth={depth} />
      )}

      {/* Lock indicator */}
      {isLocked && (
        <div className="absolute top-1 right-1 z-20 bg-amber-100 text-amber-700 rounded text-[10px] px-1.5 py-0.5 font-medium shadow-sm">
          Locked
        </div>
      )}

      {/* Interactive resize handles */}
      {isSelected && !isEditing && !isLocked && (
        <ResizeHandles nodeId={node.id} elementRef={elementRef} />
      )}

      {/* Context menu */}
      {contextMenu && (
        <ContextMenu
          nodeId={node.id}
          x={contextMenu.x}
          y={contextMenu.y}
          onClose={() => setContextMenu(null)}
        />
      )}
    </div>
  );
};
