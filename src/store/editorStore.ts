import { create } from 'zustand';
import type { EditorNode, EditorState, EditorActions, HistoryEntry, BreakpointStyles } from '@/types/editor';
import { DEFAULT_PAGE_SETTINGS } from '@/types/editor';
import { generateId } from '@/utils/uuid';
import { createPageTree } from '@/utils/defaults';

interface EditorStore extends EditorState, EditorActions {}

function cloneTree(node: EditorNode): EditorNode {
  return JSON.parse(JSON.stringify(node));
}

function findNode(tree: EditorNode, id: string): EditorNode | null {
  if (tree.id === id) return tree;
  for (const child of tree.children) {
    const found = findNode(child, id);
    if (found) return found;
  }
  return null;
}

function findParent(tree: EditorNode, id: string): { parent: EditorNode; index: number } | null {
  for (let i = 0; i < tree.children.length; i++) {
    if (tree.children[i].id === id) return { parent: tree, index: i };
    const found = findParent(tree.children[i], id);
    if (found) return found;
  }
  return null;
}

function removeNodeById(tree: EditorNode, id: string): boolean {
  const idx = tree.children.findIndex(c => c.id === id);
  if (idx !== -1) {
    tree.children.splice(idx, 1);
    return true;
  }
  for (const child of tree.children) {
    if (removeNodeById(child, id)) return true;
  }
  return false;
}

function countNodes(tree: EditorNode): number {
  let count = 1;
  for (const child of tree.children) {
    count += countNodes(child);
  }
  return count;
}

function collectIds(tree: EditorNode): string[] {
  const ids = [tree.id];
  for (const child of tree.children) {
    ids.push(...collectIds(child));
  }
  return ids;
}

const MAX_UNDO_DEPTH = 50;

export const useEditorStore = create<EditorStore>((set, get) => ({
  // State
  pageTree: createPageTree(),
  selectedIds: [],
  hoveredId: null,
  breakpoint: 'desktop',
  zoom: 100,
  panOffset: { x: 0, y: 0 },
  pageSettings: { ...DEFAULT_PAGE_SETTINGS },
  clipboard: null,
  isDragging: false,
  isEditing: false,
  editingNodeId: null,

  // Undo/Redo stacks
  undoStack: [] as HistoryEntry[],
  redoStack: [] as HistoryEntry[],

  // Selection
  selectElement: (id, multi = false) => {
    set(state => ({
      selectedIds: multi
        ? state.selectedIds.includes(id)
          ? state.selectedIds.filter(sid => sid !== id)
          : [...state.selectedIds, id]
        : [id],
    }));
  },

  deselectAll: () => set({ selectedIds: [], hoveredId: null }),

  setHoveredId: (id) => set({ hoveredId: id }),

  // Undo helper
  pushUndo: (tree: EditorNode) => {
    set(state => {
      const entry: HistoryEntry = { pageTree: cloneTree(tree), timestamp: Date.now() };
      const newStack = [...state.undoStack, entry].slice(-MAX_UNDO_DEPTH);
      return { undoStack: newStack, redoStack: [] };
    });
  },

  // Tree manipulation
  addElement: (parentId, node) => {
    const state = get();
    const tree = cloneTree(state.pageTree);
    const parent = findNode(tree, parentId);
    if (!parent) return;
    parent.children.push(node);
    get().pushUndo(state.pageTree);
    set({ pageTree: tree, selectedIds: [node.id] });
  },

  deleteElement: (id) => {
    const state = get();
    if (id === state.pageTree.id) return; // Can't delete root
    const tree = cloneTree(state.pageTree);
    removeNodeById(tree, id);
    get().pushUndo(state.pageTree);
    set({ pageTree: tree, selectedIds: [] });
  },

  duplicateElement: (id) => {
    const state = get();
    const tree = cloneTree(state.pageTree);
    const original = findNode(tree, id);
    if (!original) return;
    const parent = findParent(tree, id);
    if (!parent) return;

    const duplicate = cloneTree(original);

    // Generate new IDs for the duplicate and all its children
    function regenerateIds(node: EditorNode) {
      node.id = generateId();
      for (const child of node.children) {
        regenerateIds(child);
      }
    }
    regenerateIds(duplicate);

    // Offset styles
    if (duplicate.styles.marginLeft || duplicate.styles.marginTop) {
      const ml = parseInt(String(duplicate.styles.marginLeft || '0')) + 8;
      const mt = parseInt(String(duplicate.styles.marginTop || '0')) + 8;
      duplicate.styles.marginLeft = `${ml}px`;
      duplicate.styles.marginTop = `${mt}px`;
    }

    parent.parent.children.splice(parent.index + 1, 0, duplicate);
    get().pushUndo(state.pageTree);
    set({ pageTree: tree, selectedIds: [duplicate.id] });
  },

  updateNodeProps: (id, props) => {
    const state = get();
    const tree = cloneTree(state.pageTree);
    const node = findNode(tree, id);
    if (!node) return;
    Object.assign(node.props, props);
    get().pushUndo(state.pageTree);
    set({ pageTree: tree });
  },

  updateNodeStyles: (id, styles) => {
    const state = get();
    const tree = cloneTree(state.pageTree);
    const node = findNode(tree, id);
    if (!node) return;
    Object.assign(node.styles, styles);
    get().pushUndo(state.pageTree);
    set({ pageTree: tree });
  },

  moveElement: (id, newParentId, index) => {
    const state = get();
    const tree = cloneTree(state.pageTree);

    // Find and remove from old parent
    const nodeData = findNode(tree, id);
    if (!nodeData) return;
    const nodeClone = cloneTree(nodeData);
    removeNodeById(tree, id);

    // Add to new parent
    const newParent = findNode(tree, newParentId);
    if (!newParent) return;
    newParent.children.splice(index, 0, nodeClone);

    get().pushUndo(state.pageTree);
    set({ pageTree: tree });
  },

  reorderChildren: (parentId, fromIndex, toIndex) => {
    const state = get();
    const tree = cloneTree(state.pageTree);
    const parent = findNode(tree, parentId);
    if (!parent) return;
    const [moved] = parent.children.splice(fromIndex, 1);
    parent.children.splice(toIndex, 0, moved);
    get().pushUndo(state.pageTree);
    set({ pageTree: tree });
  },

  moveElementByDelta: (id, dx, dy) => {
    const state = get();
    const tree = cloneTree(state.pageTree);
    const node = findNode(tree, id);
    if (!node) return;

    const currentLeft = parseInt(String(node.styles.marginLeft || '0'));
    const currentTop = parseInt(String(node.styles.marginTop || '0'));
    node.styles.marginLeft = `${currentLeft + dx}px`;
    node.styles.marginTop = `${currentTop + dy}px`;

    get().pushUndo(state.pageTree);
    set({ pageTree: tree });
  },

  // Undo/Redo
  undo: () => {
    const state = get();
    if (state.undoStack.length === 0) return;
    const entry = state.undoStack[state.undoStack.length - 1];
    const newUndo = state.undoStack.slice(0, -1);
    const redoEntry: HistoryEntry = { pageTree: cloneTree(state.pageTree), timestamp: Date.now() };
    set({
      pageTree: entry.pageTree,
      undoStack: newUndo,
      redoStack: [...state.redoStack, redoEntry],
    });
  },

  redo: () => {
    const state = get();
    if (state.redoStack.length === 0) return;
    const entry = state.redoStack[state.redoStack.length - 1];
    const newRedo = state.redoStack.slice(0, -1);
    const undoEntry: HistoryEntry = { pageTree: cloneTree(state.pageTree), timestamp: Date.now() };
    set({
      pageTree: entry.pageTree,
      undoStack: [...state.undoStack, undoEntry],
      redoStack: newRedo,
    });
  },

  clearHistory: () => set({ undoStack: [], redoStack: [] }),

  // Canvas controls
  setZoom: (zoom) => set({ zoom: Math.max(25, Math.min(200, zoom)) }),
  setPanOffset: (offset) => set({ panOffset: offset }),
  setBreakpoint: (bp) => set({ breakpoint: bp }),

  // Responsive styles
  setNodeResponsiveStyle: (id, breakpoint, styles) => {
    const state = get();
    const tree = cloneTree(state.pageTree);
    const node = findNode(tree, id);
    if (!node) return;

    if (!node.responsiveStyles) {
      node.responsiveStyles = {};
    }
    if (!node.responsiveStyles[breakpoint]) {
      node.responsiveStyles[breakpoint] = {};
    }
    Object.assign(node.responsiveStyles[breakpoint]!, styles);

    get().pushUndo(state.pageTree);
    set({ pageTree: tree });
  },

  removeNodeResponsiveStyle: (id, breakpoint, keys) => {
    const state = get();
    const tree = cloneTree(state.pageTree);
    const node = findNode(tree, id);
    if (!node || !node.responsiveStyles?.[breakpoint]) return;

    for (const key of keys) {
      delete node.responsiveStyles[breakpoint]![key];
    }

    // Clean up empty objects
    if (Object.keys(node.responsiveStyles[breakpoint]!).length === 0) {
      delete node.responsiveStyles[breakpoint];
    }
    if (node.responsiveStyles && Object.keys(node.responsiveStyles).length === 0) {
      delete node.responsiveStyles;
    }

    get().pushUndo(state.pageTree);
    set({ pageTree: tree });
  },
  fitToPage: () => set({ zoom: 100, panOffset: { x: 0, y: 0 } }),

  // Page settings
  setPageSettings: (settings) => set(state => ({
    pageSettings: { ...state.pageSettings, ...settings },
  })),

  // Drag state
  setDragging: (isDragging) => set({ isDragging }),

  // Editing state
  setEditing: (isEditing) => set({ isEditing }),
  setEditingNode: (nodeId) => set({ editingNodeId: nodeId, isEditing: nodeId !== null }),

  // Page tree
  setPageTree: (tree) => set({ pageTree: tree, selectedIds: [], undoStack: [], redoStack: [] }),

  // Clipboard
  copyElement: (id) => {
    const state = get();
    const node = findNode(state.pageTree, id);
    if (node) set({ clipboard: cloneTree(node) });
  },

  pasteElement: () => {
    const state = get();
    if (!state.clipboard) return;

    // Pasta into root container or first selected container
    let targetId = state.pageTree.id;
    if (state.selectedIds.length > 0) {
      const sel = state.selectedIds[0];
      const selNode = findNode(state.pageTree, sel);
      if (selNode && selNode.type === 'Container') {
        targetId = sel;
      } else {
        const parent = findParent(state.pageTree, sel);
        if (parent) targetId = parent.parent.id;
      }
    }

    const tree = cloneTree(state.pageTree);
    const duplicate = cloneTree(state.clipboard);

    function regenerateIds(node: EditorNode) {
      node.id = generateId();
      for (const child of node.children) {
        regenerateIds(child);
      }
    }
    regenerateIds(duplicate);

    const target = findNode(tree, targetId);
    if (!target) return;
    target.children.push(duplicate);

    get().pushUndo(state.pageTree);
    set({ pageTree: tree, selectedIds: [duplicate.id] });
  },

  // Lock
  lockElement: (id, locked) => {
    const state = get();
    const tree = cloneTree(state.pageTree);
    const node = findNode(tree, id);
    if (!node) return;
    node.locked = locked;
    set({ pageTree: tree });
  },

  // Multi-select group operations
  deleteSelectedElements: () => {
    const state = get();
    if (state.selectedIds.length === 0) return;
    const tree = cloneTree(state.pageTree);
    for (const id of state.selectedIds) {
      if (id !== tree.id) {
        removeNodeById(tree, id);
        // Note: if a parent is removed, its children are also removed.
        // Subsequent child IDs in the selection will silently no-op.
      }
    }
    get().pushUndo(state.pageTree);
    set({ pageTree: tree, selectedIds: [] });
  },

  moveSelectedElementsByDelta: (dx, dy) => {
    const state = get();
    const tree = cloneTree(state.pageTree);
    for (const id of state.selectedIds) {
      const node = findNode(tree, id);
      if (node) {
        const currentLeft = parseInt(String(node.styles.marginLeft || '0'));
        const currentTop = parseInt(String(node.styles.marginTop || '0'));
        node.styles.marginLeft = `${currentLeft + dx}px`;
        node.styles.marginTop = `${currentTop + dy}px`;
      }
    }
    get().pushUndo(state.pageTree);
    set({ pageTree: tree });
  },
}));
