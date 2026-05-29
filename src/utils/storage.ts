import type { ProjectMeta, ProjectData, StoredProjects } from '@/types/project';
import type { EditorNode, PageSettings } from '@/types/editor';
import { DEFAULT_PAGE_SETTINGS } from '@/types/editor';

const STORAGE_KEYS = {
  PROJECTS_INDEX: 'vwb-projects',
  PROJECT_DATA_PREFIX: 'vwb-project-',
};

export function loadProjectList(): ProjectMeta[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PROJECTS_INDEX);
    if (!raw) return [];
    const data = JSON.parse(raw) as StoredProjects;
    return data.projects || [];
  } catch {
    return [];
  }
}

export function saveProjectList(projects: ProjectMeta[]): void {
  try {
    localStorage.setItem(
      STORAGE_KEYS.PROJECTS_INDEX,
      JSON.stringify({ projects } satisfies StoredProjects)
    );
  } catch (e) {
    console.error('Failed to save project list:', e);
  }
}

export function loadProject(projectId: string): ProjectData | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PROJECT_DATA_PREFIX + projectId);
    if (!raw) return null;
    return JSON.parse(raw) as ProjectData;
  } catch {
    return null;
  }
}

export function saveProject(projectId: string, data: ProjectData): void {
  try {
    localStorage.setItem(
      STORAGE_KEYS.PROJECT_DATA_PREFIX + projectId,
      JSON.stringify(data)
    );
  } catch (e) {
    console.error('Failed to save project:', e);
    throw e;
  }
}

export function deleteProject(projectId: string): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.PROJECT_DATA_PREFIX + projectId);
    } catch (e) {
    console.error('Failed to delete project:', e);
  }
}

export function countPages(tree: EditorNode): number {
  let count = 1;
  for (const child of tree.children) {
    count += countPages(child);
  }
  return count;
}

export function createNewProjectData(
  projectId: string,
  name: string,
  tree: EditorNode
): ProjectData {
  return {
    meta: {
      id: projectId,
      name,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      pageCount: countPages(tree),
    },
    pageTree: tree,
    pageSettings: { ...DEFAULT_PAGE_SETTINGS },
  };
}
