import type { EditorNode } from '@/types/editor';
import { generateId } from './uuid';

export function createDefaultNode(type: string): EditorNode {
  const id = generateId();
  switch (type) {
    case 'Container':
      return {
        id,
        type: 'Container',
        locked: false,
        props: { direction: 'column', gap: '16px' },
        styles: {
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
        children: [],
      };
    case 'Text':
      return {
        id,
        type: 'Text',
        locked: false,
        props: { content: 'Heading Text', tag: 'h2' },
        styles: {
          fontSize: '32px',
          fontWeight: '700',
          color: '#111827',
          fontFamily: 'Inter',
          textAlign: 'left',
          lineHeight: '1.2',
        },
        children: [],
      };
    case 'Button':
      return {
        id,
        type: 'Button',
        locked: false,
        props: { label: 'Click Me', variant: 'primary' },
        styles: {
          backgroundColor: '#3b82f6',
          color: '#ffffff',
          borderRadius: '8px',
          padding: '12px 24px',
          fontSize: '16px',
          fontWeight: '500',
          border: 'none',
          cursor: 'pointer',
        },
        children: [],
      };
    case 'Image':
      return {
        id,
        type: 'Image',
        locked: false,
        props: {
          src: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800',
          alt: 'Placeholder image',
          objectFit: 'cover',
        },
        styles: {
          width: '100%',
          height: '300px',
          borderRadius: '8px',
          objectFit: 'cover',
        },
        children: [],
      };
    default:
      return {
        id,
        type,
        locked: false,
        props: {},
        styles: {},
        children: [],
      };
  }
}

export function createPageTree(): EditorNode {
  return {
    id: generateId(),
    type: 'Container',
    locked: false,
    props: { direction: 'column', gap: '0px' },
    styles: {
      width: '100%',
      minHeight: '100%',
      padding: '0px',
      backgroundColor: '#ffffff',
      display: 'flex',
      flexDirection: 'column',
    },
    children: [
      createDefaultNode('Container'),
    ],
  };
}
