import React from 'react';
import type { EditorNode } from '@/types/editor';
import { useEditorStore } from '@/store/editorStore';
import { ComponentRegistry } from '@/registry/ComponentRegistry';
import { CanvasElement } from './CanvasElement';
import { getEffectiveStyles } from '@/utils/responsive';

interface CanvasElementInnerProps {
  node: EditorNode;
  depth: number;
}

export const CanvasElementInner: React.FC<CanvasElementInnerProps> = ({ node, depth }) => {
  const breakpoint = useEditorStore(s => s.breakpoint);
  const effectiveStyles = getEffectiveStyles(node, breakpoint);
  const def = ComponentRegistry[node.type];

  if (!def) {
    return (
      <div style={{ padding: 16, border: '2px dashed #e2e8f0', borderRadius: 4, color: '#94a3b8', textAlign: 'center' }}>
        Unknown component: <strong>{node.type}</strong>
      </div>
    );
  }

  const Renderer = def.renderer;

  if (def.isContainer) {
    return (
      <div style={{ position: 'relative', ...(effectiveStyles as React.CSSProperties) }}>
        {node.children.length === 0 && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#94a3b8',
              fontSize: 12,
              pointerEvents: 'none',
              border: '1px dashed #e2e8f0',
              borderRadius: 4,
              margin: 4,
            }}
          >
            Drop components here
          </div>
        )}
        {node.children.map((child) => (
          <CanvasElement key={child.id} node={child} depth={depth + 1} />
        ))}
      </div>
    );
  }

  // Pass effective styles to leaf renderers via node clone
  const nodeWithEffectiveStyles: EditorNode = {
    ...node,
    styles: effectiveStyles,
  };
  return <Renderer node={nodeWithEffectiveStyles} />;
};
