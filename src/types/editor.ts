export interface EditorNode {
  id: string;
  type: string;
  props: Record<string, unknown>;
  styles: Record<string, string | number>;
  /** Breakpoint-specific style overrides (only overridden values stored here) */
  responsiveStyles?: {
    tablet?: Record<string, string | number>;
    mobile?: Record<string, string | number>;
  };
  locked?: boolean;
  children: EditorNode[];
}

export type Breakpoint = 'desktop' | 'tablet' | 'mobile';

export interface BreakpointStyles {
  desktop: Record<string, string | number>;
  tablet?: Record<string, string | number>;
  mobile?: Record<string, string | number>;
}

export interface PageSettings {
  canvasWidth: number;
  backgroundColor: string;
}

export interface EditorState {
  pageTree: EditorNode;
  selectedIds: string[];
  hoveredId: string | null;
  breakpoint: Breakpoint;
  zoom: number;
  panOffset: { x: number; y: number };
  pageSettings: PageSettings;
  clipboard: EditorNode | null;
  isDragging: boolean;
  isEditing: boolean;
  editingNodeId: string | null;
  undoStack: HistoryEntry[];
  redoStack: HistoryEntry[];
}

export interface HistoryEntry {
  pageTree: EditorNode;
  timestamp: number;
}

export interface EditorActions {
  // Selection
  selectElement: (id: string, multi?: boolean) => void;
  deselectAll: () => void;
  setHoveredId: (id: string | null) => void;

  // Tree manipulation
  addElement: (parentId: string, node: EditorNode, index?: number) => void;
  deleteElement: (id: string) => void;
  duplicateElement: (id: string) => void;
  updateNodeProps: (id: string, props: Record<string, unknown>) => void;
  updateNodeStyles: (id: string, styles: Record<string, string | number>) => void;
  moveElement: (id: string, newParentId: string, index: number) => void;
  reorderChildren: (parentId: string, fromIndex: number, toIndex: number) => void;

  // Element movement
  moveElementByDelta: (id: string, dx: number, dy: number) => void;

  // Undo/Redo
  undo: () => void;
  redo: () => void;
  clearHistory: () => void;

  // Canvas controls
  setZoom: (zoom: number) => void;
  setPanOffset: (offset: { x: number; y: number }) => void;
  setBreakpoint: (bp: Breakpoint) => void;
  fitToPage: () => void;

  // Responsive styles
  setNodeResponsiveStyle: (id: string, breakpoint: Exclude<Breakpoint, 'desktop'>, styles: Record<string, string | number>) => void;
  removeNodeResponsiveStyle: (id: string, breakpoint: Exclude<Breakpoint, 'desktop'>, keys: string[]) => void;

  // Page settings
  setPageSettings: (settings: Partial<PageSettings>) => void;

  // Drag state
  setDragging: (isDragging: boolean) => void;

  // Editing state
  setEditing: (isEditing: boolean) => void;
  setEditingNode: (nodeId: string | null) => void;

  // Page operations
  setPageTree: (tree: EditorNode) => void;

  // Clipboard
  copyElement: (id: string) => void;
  pasteElement: () => void;

  // Lock
  lockElement: (id: string, locked: boolean) => void;

  // Multi-select group operations
  deleteSelectedElements: () => void;
  moveSelectedElementsByDelta: (dx: number, dy: number) => void;

  // Internal - push undo state
  pushUndo: (tree: EditorNode) => void;
}

export const BREAKPOINT_WIDTHS: Record<Breakpoint, number> = {
  desktop: 1280,
  tablet: 768,
  mobile: 375,
};

export const DEFAULT_PAGE_SETTINGS: PageSettings = {
  canvasWidth: 1280,
  backgroundColor: '#ffffff',
};
