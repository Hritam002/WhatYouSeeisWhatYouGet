import React, { useState, useEffect, useCallback } from 'react';
import { useProjectStore } from '@/store/projectStore';
import {
  Plus,
  FolderOpen,
  MoreHorizontal,
  Edit3,
  Trash2,
  Clock,
  FileText,
  AlertCircle,
} from 'lucide-react';

export const ProjectDashboard: React.FC = () => {
  const projects = useProjectStore((s) => s.projects);
  const isLoading = useProjectStore((s) => s.isLoading);
  const loadProjects = useProjectStore((s) => s.loadProjects);
  const createProject = useProjectStore((s) => s.createProject);
  const openProject = useProjectStore((s) => s.openProject);
  const renameProject = useProjectStore((s) => s.renameProject);
  const deleteProjectStore = useProjectStore((s) => s.deleteProject);

  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [menuOpen, setMenuOpen] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const handleCreate = useCallback(() => {
    if (newName.trim()) {
      createProject(newName.trim());
      setNewName('');
      setShowCreate(false);
    }
  }, [newName, createProject]);

  const handleRename = useCallback((id: string) => {
    if (renameValue.trim()) {
      renameProject(id, renameValue.trim());
      setRenameId(null);
      setRenameValue('');
    }
  }, [renameValue, renameProject]);

  const handleDelete = useCallback((id: string) => {
    deleteProjectStore(id);
    setConfirmDelete(null);
    setMenuOpen(null);
  }, [deleteProjectStore]);

  const formatDate = (ts: number) => {
    const date = new Date(ts);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) {
      const hours = Math.floor(diff / (1000 * 60 * 60));
      if (hours === 0) {
        const mins = Math.floor(diff / (1000 * 60));
        return mins <= 1 ? 'Just now' : `${mins}m ago`;
      }
      return `${hours}h ago`;
    }
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
    });
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-slate-50">
      {/* Header */}
      <header className="h-16 bg-white border-b border-slate-200 flex items-center px-6">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-blue-600 rounded-xl flex items-center justify-center">
            <svg viewBox="0 0 24 24" className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
            </svg>
          </div>
          <div>
            <h1 className="text-lg font-semibold text-slate-800">Website Builder</h1>
            <p className="text-xs text-slate-400">Visual WYSIWYG Editor</p>
          </div>
        </div>
        <div className="flex-1" />
        <button
          onClick={() => {
            setShowCreate(true);
            setNewName('');
          }}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
        >
          <Plus size={16} />
          New Project
        </button>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-5xl mx-auto px-6 py-8">
          {/* Create new project dialog */}
          {showCreate && (
            <div className="mb-6 p-4 bg-white border border-slate-200 rounded-xl shadow-sm">
              <h3 className="text-sm font-semibold text-slate-700 mb-3">Create New Project</h3>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Enter project name..."
                  className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-400"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCreate();
                    if (e.key === 'Escape') setShowCreate(false);
                  }}
                />
                <button
                  onClick={handleCreate}
                  disabled={!newName.trim()}
                  className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Create
                </button>
                <button
                  onClick={() => setShowCreate(false)}
                  className="px-3 py-2 text-sm text-slate-600 hover:text-slate-800 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Project grid */}
          {isLoading ? (
            <div className="flex items-center justify-center py-20">
              <div className="animate-spin w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full" />
            </div>
          ) : projects.length === 0 && !showCreate ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mb-4">
                <FolderOpen size={28} className="text-slate-400" />
              </div>
              <h3 className="text-lg font-semibold text-slate-700 mb-1">No projects yet</h3>
              <p className="text-sm text-slate-400 mb-6 max-w-sm">
                Create your first website project to get started with the visual builder.
              </p>
              <button
                onClick={() => {
                  setShowCreate(true);
                  setNewName('');
                }}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Plus size={16} />
                Create Your First Project
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {projects.map((project) => (
                <div
                  key={project.id}
                  className="group relative bg-white border border-slate-200 rounded-xl hover:border-blue-300 hover:shadow-md transition-all cursor-pointer"
                  onClick={() => {
                    if (renameId !== project.id && confirmDelete !== project.id) {
                      openProject(project.id);
                    }
                  }}
                >
                  {/* Project thumbnail area */}
                  <div className="h-32 bg-gradient-to-br from-slate-50 to-slate-100 rounded-t-xl border-b border-slate-100 flex items-center justify-center">
                    <div className="w-12 h-12 bg-white rounded-xl shadow-sm border border-slate-200 flex items-center justify-center">
                      <FileText size={22} className="text-blue-500" />
                    </div>
                  </div>

                  {/* Project info */}
                  <div className="p-4">
                    {renameId === project.id ? (
                      <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="text"
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          className="flex-1 px-2 py-1 text-sm font-medium border border-blue-400 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-400"
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleRename(project.id);
                            if (e.key === 'Escape') setRenameId(null);
                          }}
                          onBlur={() => {
                            if (renameValue.trim()) {
                              handleRename(project.id);
                            } else {
                              setRenameId(null);
                            }
                          }}
                        />
                      </div>
                    ) : (
                      <h3 className="text-sm font-semibold text-slate-700 truncate pr-6">
                        {project.name}
                      </h3>
                    )}

                    <div className="flex items-center gap-3 mt-2 text-xs text-slate-400">
                      <span className="flex items-center gap-1">
                        <Clock size={11} />
                        {formatDate(project.updatedAt)}
                      </span>
                      <span className="flex items-center gap-1">
                        <FileText size={11} />
                        {project.pageCount} {project.pageCount === 1 ? 'page' : 'pages'}
                      </span>
                    </div>
                  </div>

                  {/* Context menu */}
                  <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setMenuOpen(menuOpen === project.id ? null : project.id);
                        setConfirmDelete(null);
                      }}
                      className="w-7 h-7 flex items-center justify-center bg-white border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-400 hover:text-slate-600 shadow-sm"
                    >
                      <MoreHorizontal size={14} />
                    </button>

                    {menuOpen === project.id && (
                      <>
                        <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(null)} />
                        <div className="absolute right-0 top-full mt-1 bg-white border border-slate-200 rounded-lg shadow-lg z-20 py-1 min-w-[140px]">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setRenameId(project.id);
                              setRenameValue(project.name);
                              setMenuOpen(null);
                            }}
                            className="w-full px-3 py-2 text-xs text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                          >
                            <Edit3 size={12} />
                            Rename
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDelete(project.id);
                              setMenuOpen(null);
                            }}
                            className="w-full px-3 py-2 text-xs text-left text-red-600 hover:bg-red-50 flex items-center gap-2"
                          >
                            <Trash2 size={12} />
                            Delete
                          </button>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Delete confirmation */}
                  {confirmDelete === project.id && (
                    <>
                      <div className="fixed inset-0 z-20" onClick={() => setConfirmDelete(null)} />
                      <div className="absolute inset-0 z-30 bg-white/95 rounded-xl flex items-center justify-center p-4" onClick={(e) => e.stopPropagation()}>
                        <div className="text-center">
                          <AlertCircle size={28} className="text-red-500 mx-auto mb-2" />
                          <p className="text-sm font-medium text-slate-700 mb-1">Delete "{project.name}"?</p>
                          <p className="text-xs text-slate-400 mb-4">This action cannot be undone.</p>
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => handleDelete(project.id)}
                              className="px-3 py-1.5 bg-red-600 text-white text-xs font-medium rounded-lg hover:bg-red-700 transition-colors"
                            >
                              Delete
                            </button>
                            <button
                              onClick={() => setConfirmDelete(null)}
                              className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-800 transition-colors"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
