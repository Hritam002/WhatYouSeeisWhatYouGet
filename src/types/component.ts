import type { EditorNode } from './editor';

export interface PropDefinition {
  name: string;
  label: string;
  type: 'string' | 'number' | 'boolean' | 'select' | 'color' | 'image';
  defaultValue: unknown;
  options?: { label: string; value: string }[];
}

export interface ComponentDefinition {
  type: string;
  label: string;
  category: ComponentCategory;
  icon: string;
  isContainer: boolean;
  defaultProps: Record<string, unknown>;
  defaultStyles: Record<string, string | number>;
  propDefinitions: PropDefinition[];
  renderer: React.ComponentType<{ node: EditorNode; isSelected?: boolean }>;
}

export type ComponentCategory =
  | 'layout'
  | 'typography'
  | 'media'
  | 'forms'
  | 'navigation'
  | 'composite';
