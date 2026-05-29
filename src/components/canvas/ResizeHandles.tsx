import React, { useCallback, useRef, useEffect } from 'react';
import { useEditorStore } from '@/store/editorStore';

interface ResizeHandlesProps {
  nodeId: string;
  elementRef: React.RefObject<HTMLDivElement | null>;
}

type HandlePosition =
  | 'top-left' | 'top-center' | 'top-right'
  | 'middle-left' | 'middle-right'
  | 'bottom-left' | 'bottom-center' | 'bottom-right';

const HANDLE_POSITIONS: HandlePosition[] = [
  'top-left', 'top-center', 'top-right',
  'middle-left', 'middle-right',
  'bottom-left', 'bottom-center', 'bottom-right',
];

export const ResizeHandles: React.FC<ResizeHandlesProps> = ({ nodeId, elementRef }) => {
  const updateNodeStyles = useEditorStore(s => s.updateNodeStyles);
  const dragState = useRef<{
    handle: HandlePosition;
    startX: number;
    startY: number;
    startWidth: number;
    startHeight: number;
    startLeft: number;
    startTop: number;
  } | null>(null);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!dragState.current || !elementRef.current) return;

    const { handle, startX, startY, startWidth, startHeight, startLeft, startTop } = dragState.current;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    let newWidth = startWidth;
    let newHeight = startHeight;
    let newLeft = startLeft;
    let newTop = startTop;

    // Horizontal resizing
    if (handle.includes('right')) {
      newWidth = Math.max(20, startWidth + dx);
    }
    if (handle.includes('left')) {
      newWidth = Math.max(20, startWidth - dx);
      newLeft = startLeft + dx;
    }

    // Vertical resizing
    if (handle.includes('bottom')) {
      newHeight = Math.max(20, startHeight + dy);
    }
    if (handle.includes('top')) {
      newHeight = Math.max(20, startHeight - dy);
      newTop = startTop + dy;
    }

    // Apply during drag (direct DOM for responsiveness)
    const el = elementRef.current;
    el.style.width = `${newWidth}px`;
    el.style.height = `${newHeight}px`;

    // Update position if resizing from left or top
    if (handle.startsWith('left') || handle.includes('left')) {
      el.style.marginLeft = `${newLeft}px`;
    }
    if (handle.startsWith('top') || handle.includes('top')) {
      el.style.marginTop = `${newTop}px`;
    }

    // Store final values for mouseup
    dragState.current = {
      ...dragState.current,
      startWidth: newWidth,
      startHeight: newHeight,
      startLeft: newLeft,
      startTop: newTop,
    };
  }, [elementRef]);

  const handleMouseUp = useCallback(() => {
    if (!dragState.current) return;

    const { startWidth, startHeight, startLeft, startTop } = dragState.current;
    const updates: Record<string, string | number> = {
      width: `${startWidth}px`,
      height: `${startHeight}px`,
    };
    if (startLeft !== 0) updates.marginLeft = `${startLeft}px`;
    if (startTop !== 0) updates.marginTop = `${startTop}px`;

    updateNodeStyles(nodeId, updates);
    dragState.current = null;

    document.body.style.cursor = '';
    document.body.style.userSelect = '';
  }, [nodeId, updateNodeStyles]);

  // Store the latest handlers in refs to avoid stale closure issues
  const mouseMoveRef = useRef(handleMouseMove);
  const mouseUpRef = useRef(handleMouseUp);
  mouseMoveRef.current = handleMouseMove;
  mouseUpRef.current = handleMouseUp;

  // Store active listener cleanup in a ref
  const cleanupRef = useRef<(() => void) | null>(null);

  const handleMouseDown = useCallback((e: React.MouseEvent, position: HandlePosition) => {
    e.preventDefault();
    e.stopPropagation();
    if (!elementRef.current) return;

    const rect = elementRef.current.getBoundingClientRect();
    const currentLeft = parseInt(String(elementRef.current.style.marginLeft || '0'), 10) || 0;
    const currentTop = parseInt(String(elementRef.current.style.marginTop || '0'), 10) || 0;

    dragState.current = {
      handle: position,
      startX: e.clientX,
      startY: e.clientY,
      startWidth: rect.width,
      startHeight: rect.height,
      startLeft: currentLeft,
      startTop: currentTop,
    };

    const onMove = (ev: MouseEvent) => mouseMoveRef.current(ev);
    const onUp = () => {
      mouseUpRef.current();
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      cleanupRef.current = null;
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);

    cleanupRef.current = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };

    document.body.style.cursor = getCursorForHandle(position);
    document.body.style.userSelect = 'none';
  }, [elementRef]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (cleanupRef.current) {
        cleanupRef.current();
        cleanupRef.current = null;
      }
    };
  }, []);

  return (
    <>
      {HANDLE_POSITIONS.map((pos) => (
        <div
          key={pos}
          className="resize-handle"
          style={getHandleStyle(pos)}
          onMouseDown={(e) => handleMouseDown(e, pos)}
        />
      ))}
    </>
  );
};

function getHandleStyle(position: HandlePosition): React.CSSProperties {
  const base: React.CSSProperties = {
    width: 8,
    height: 8,
    background: 'white',
    border: '2px solid #3b82f6',
    borderRadius: 1,
    position: 'absolute',
    zIndex: 20,
  };

  switch (position) {
    case 'top-left':
      return { ...base, top: -4, left: -4, cursor: 'nw-resize' };
    case 'top-center':
      return { ...base, top: -4, left: '50%', marginLeft: -4, cursor: 'n-resize' };
    case 'top-right':
      return { ...base, top: -4, right: -4, cursor: 'ne-resize' };
    case 'middle-left':
      return { ...base, top: '50%', left: -4, marginTop: -4, cursor: 'w-resize' };
    case 'middle-right':
      return { ...base, top: '50%', right: -4, marginTop: -4, cursor: 'e-resize' };
    case 'bottom-left':
      return { ...base, bottom: -4, left: -4, cursor: 'sw-resize' };
    case 'bottom-center':
      return { ...base, bottom: -4, left: '50%', marginLeft: -4, cursor: 's-resize' };
    case 'bottom-right':
      return { ...base, bottom: -4, right: -4, cursor: 'se-resize' };
  }
}

function getCursorForHandle(position: HandlePosition): string {
  switch (position) {
    case 'top-left': return 'nw-resize';
    case 'top-center': return 'n-resize';
    case 'top-right': return 'ne-resize';
    case 'middle-left': return 'w-resize';
    case 'middle-right': return 'e-resize';
    case 'bottom-left': return 'sw-resize';
    case 'bottom-center': return 's-resize';
    case 'bottom-right': return 'se-resize';
  }
}
