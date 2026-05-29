export interface ProjectMeta {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  pageCount: number;
}

export interface ProjectData {
  meta: ProjectMeta;
  pageTree: import('./editor').EditorNode;
  pageSettings: import('./editor').PageSettings;
}

export interface StoredProjects {
  projects: ProjectMeta[];
}
