import React from 'react';
import type { EditorNode } from '@/types/editor';
import type { ComponentDefinition } from '@/types/component';
import { sanitizeHtml } from '@/utils/sanitize';

// Simple leaf component renderers (no circular deps)
const TextRenderer: React.FC<{ node: EditorNode }> = ({ node }) => {
  const { content = '', tag = 'p' } = node.props as { content?: string; tag?: string };
  const Tag = tag as keyof JSX.IntrinsicElements;
  const style: React.CSSProperties = {
    ...node.styles,
    margin: 0,
  };
  // Check if content contains HTML tags (from RTE) or is plain text
  const containsHtml = /^\s*<[a-z][\s\S]*?>/i.test(String(content));
  if (containsHtml) {
    const sanitized = sanitizeHtml(String(content));
    return <Tag style={style} dangerouslySetInnerHTML={{ __html: sanitized }} />;
  }
  return <Tag style={style}>{String(content)}</Tag>;
};

const ButtonRenderer: React.FC<{ node: EditorNode }> = ({ node }) => {
  const { label = 'Button' } = node.props as { label?: string };
  const style: React.CSSProperties = {
    ...node.styles,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    textDecoration: 'none',
  };
  return (
    <button style={style} className="select-none">
      {String(label)}
    </button>
  );
};

const ImageRenderer: React.FC<{ node: EditorNode }> = ({ node }) => {
  const { src = '', alt = '', objectFit = 'cover' } = node.props as { src?: string; alt?: string; objectFit?: string };
  const style: React.CSSProperties = {
    ...node.styles,
    objectFit: objectFit as React.CSSProperties['objectFit'],
  };
  return (
    <img src={String(src)} alt={String(alt)} style={style} draggable={false} />
  );
};

// Container renderer - only renders its own div, children rendered by CanvasElementInner
const ContainerRenderer: React.FC<{ node: EditorNode }> = ({ node }) => {
  const style: React.CSSProperties = {
    ...node.styles,
    position: 'relative',
    minHeight: node.styles.minHeight || 100,
  };
  return (
    <div style={style}>
      {/* Children are rendered by CanvasElementInner */}
    </div>
  );
};

export const ComponentRegistry: Record<string, ComponentDefinition> = {
  Text: {
    type: 'Text',
    label: 'Text',
    category: 'typography',
    icon: 'Type',
    isContainer: false,
    defaultProps: { content: '<h2>Heading Text</h2>', tag: 'h2' },
    defaultStyles: {
      fontSize: '32px',
      fontWeight: '700',
      color: '#111827',
      fontFamily: 'Inter',
      textAlign: 'left',
      lineHeight: '1.2',
    },
    propDefinitions: [
      { name: 'content', label: 'Content', type: 'string', defaultValue: 'Text' },
      { name: 'tag', label: 'Tag', type: 'select', defaultValue: 'p', options: [
        { label: 'H1', value: 'h1' },
        { label: 'H2', value: 'h2' },
        { label: 'H3', value: 'h3' },
        { label: 'H4', value: 'h4' },
        { label: 'H5', value: 'h5' },
        { label: 'H6', value: 'h6' },
        { label: 'Paragraph', value: 'p' },
        { label: 'Span', value: 'span' },
      ]},
    ],
    renderer: TextRenderer,
  },
  Button: {
    type: 'Button',
    label: 'Button',
    category: 'forms',
    icon: 'Square',
    isContainer: false,
    defaultProps: { label: 'Click Me', variant: 'primary' },
    defaultStyles: {
      backgroundColor: '#3b82f6',
      color: '#ffffff',
      borderRadius: '8px',
      padding: '12px 24px',
      fontSize: '16px',
      fontWeight: '500',
      border: 'none',
      cursor: 'pointer',
    },
    propDefinitions: [
      { name: 'label', label: 'Label', type: 'string', defaultValue: 'Button' },
      { name: 'variant', label: 'Variant', type: 'select', defaultValue: 'primary', options: [
        { label: 'Primary', value: 'primary' },
        { label: 'Secondary', value: 'secondary' },
        { label: 'Outline', value: 'outline' },
      ]},
    ],
    renderer: ButtonRenderer,
  },
  Image: {
    type: 'Image',
    label: 'Image',
    category: 'media',
    icon: 'Image',
    isContainer: false,
    defaultProps: { src: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800', alt: 'Image', objectFit: 'cover' },
    defaultStyles: {
      width: '100%',
      height: '300px',
      borderRadius: '8px',
      objectFit: 'cover',
    },
    propDefinitions: [
      { name: 'src', label: 'Image URL', type: 'string', defaultValue: '' },
      { name: 'alt', label: 'Alt Text', type: 'string', defaultValue: 'Image' },
      { name: 'objectFit', label: 'Object Fit', type: 'select', defaultValue: 'cover', options: [
        { label: 'Cover', value: 'cover' },
        { label: 'Contain', value: 'contain' },
        { label: 'Fill', value: 'fill' },
      ]},
    ],
    renderer: ImageRenderer,
  },
  Container: {
    type: 'Container',
    label: 'Container',
    category: 'layout',
    icon: 'Layout',
    isContainer: true,
    defaultProps: { direction: 'column', gap: '16px' },
    defaultStyles: {
      width: '100%',
      minHeight: '200px',
      padding: '24px',
      backgroundColor: '#ffffff',
      display: 'flex',
      flexDirection: 'column',
      gap: '16px',
      alignItems: 'flex-start',
      justifyContent: 'flex-start',
    },
    propDefinitions: [
      { name: 'direction', label: 'Direction', type: 'select', defaultValue: 'column', options: [
        { label: 'Row', value: 'row' },
        { label: 'Column', value: 'column' },
      ]},
      { name: 'gap', label: 'Gap', type: 'string', defaultValue: '16px' },
    ],
    renderer: ContainerRenderer,
  },
};
