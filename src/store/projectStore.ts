import { create } from 'zustand';
import type { ProjectMeta, ProjectData } from '@/types/project';
import { DEFAULT_PAGE_SETTINGS } from '@/types/editor';
import { generateId } from '@/utils/uuid';
import { createPageTree } from '@/utils/defaults';
import {
  loadProjectList,
  saveProjectList,
  loadProject,
  saveProject,
  deleteProject as deleteProjectStorage,
  createNewProjectData,
  countPages,
} from '@/utils/storage';
import { useEditorStore } from './editorStore';
import { clearGlobalCopiedStyles } from '@/components/canvas/ContextMenu';

export type ViewType = 'dashboard' | 'editor';

interface ProjectStore {
  // View
  view: ViewType;
  setView: (view: ViewType) => void;

  // Project list
  projects: ProjectMeta[];
  isLoading: boolean;
  loadProjects: () => void;

  // Current project
  currentProjectId: string | null;
  currentProject: ProjectData | null;
  openProject: (id: string) => void;
  createProject: (name: string) => string;
  renameProject: (id: string, name: string) => void;
  deleteProject: (id: string) => void;
  saveCurrentProject: (tree?: import('@/types/editor').EditorNode, settings?: import('@/types/editor').PageSettings) => void;
  closeProject: () => void;

  // Save status
  saveStatus: 'saved' | 'saving' | 'unsaved' | 'error';
  setSaveStatus: (status: 'saved' | 'saving' | 'unsaved' | 'error') => void;
  lastSavedAt: number | null;
}

export const useProjectStore = create<ProjectStore>((set, get) => ({
  // View
  view: 'dashboard',
  setView: (view) => set({ view }),

  // Project list
  projects: [],
  isLoading: false,
  loadProjects: () => {
    set({ isLoading: true });
    const projects = loadProjectList();
    set({ projects, isLoading: false });
  },

  // Current project
  currentProjectId: null,
  currentProject: null,

  openProject: (id) => {
    clearGlobalCopiedStyles();
    const project = loadProject(id);
    if (project) {
      // Populate the editor store with the project's data
      useEditorStore.getState().setPageTree(project.pageTree);
      useEditorStore.getState().setPageSettings(project.pageSettings);

      set({
        currentProjectId: id,
        currentProject: project,
        view: 'editor',
        saveStatus: 'saved',
        lastSavedAt: Date.now(),
      });
    }
  },

  createProject: (name) => {
    clearGlobalCopiedStyles();
    const id = generateId();
    const tree = createPageTree();
    const projectData = createNewProjectData(id, name, tree);

    // Save project data
    saveProject(id, projectData);

    // Populate editor store with new project
    useEditorStore.getState().setPageTree(tree);
    useEditorStore.getState().setPageSettings({ ...DEFAULT_PAGE_SETTINGS });

    // Update project list
    const projects = loadProjectList();
    projects.unshift(projectData.meta);
    saveProjectList(projects);

    set({
      projects,
      currentProjectId: id,
      currentProject: projectData,
      view: 'editor',
      saveStatus: 'saved',
      lastSavedAt: Date.now(),
    });

    return id;
  },

  renameProject: (id, name) => {
    const projects = loadProjectList();
    const idx = projects.findIndex((p) => p.id === id);
    if (idx !== -1) {
      projects[idx] = { ...projects[idx], name, updatedAt: Date.now() };
      saveProjectList(projects);
      set({ projects });

      // Also update current project if open
      const current = get().currentProject;
      if (current && current.meta.id === id) {
        set({
          currentProject: {
            ...current,
            meta: { ...current.meta, name, updatedAt: Date.now() },
          },
        });
      }
    }
  },

  deleteProject: (id) => {
    deleteProjectStorage(id);
    const projects = loadProjectList().filter(p => p.id !== id);
    saveProjectList(projects);
    set({ projects });

    // Close if currently open
    if (get().currentProjectId === id) {
      set({
        currentProjectId: null,
        currentProject: null,
        view: 'dashboard',
      });
    }
  },

  saveCurrentProject: (tree, settings) => {
    const state = get();
    const projectId = state.currentProjectId;
    const project = state.currentProject;
    if (!projectId || !project) return;

    set({ saveStatus: 'saving' });

    try {
      const updatedMeta = {
        ...project.meta,
        updatedAt: Date.now(),
        pageCount: tree ? countPages(tree) : project.meta.pageCount,
      };

      const updatedData: ProjectData = {
        meta: updatedMeta,
        pageTree: tree || project.pageTree,
        pageSettings: settings || project.pageSettings,
      };

      saveProject(projectId, updatedData);

      // Update the project list too
      const projects = loadProjectList();
      const idx = projects.findIndex((p) => p.id === projectId);
      if (idx !== -1) {
        projects[idx] = updatedMeta;
        saveProjectList(projects);
      }

      set({
        currentProject: updatedData,
        saveStatus: 'saved',
        lastSavedAt: Date.now(),
        projects: idx !== -1
          ? projects.map((p) => (p.id === projectId ? updatedMeta : p))
          : state.projects,
      });
    } catch {
      set({ saveStatus: 'error' });
    }
  },

  closeProject: () => {
    clearGlobalCopiedStyles();
    set({
      currentProjectId: null,
      currentProject: null,
      view: 'dashboard',
      saveStatus: 'saved',
    });
  },

  // Save status
  saveStatus: 'saved',
  setSaveStatus: (status) => set({ saveStatus: status }),
  lastSavedAt: null,
}));
