import React, { useState, useEffect, useRef } from 'react';
import { useDrive } from '../context/DriveContext';
import { useAuth } from '../context/AuthContext';
import { 
  Folder, 
  FileText, 
  Image as ImageIcon, 
  Film, 
  Music, 
  FileCode, 
  FileSpreadsheet, 
  File, 
  ChevronRight, 
  Star, 
  Trash2, 
  MoreVertical, 
  Download, 
  RefreshCw, 
  FolderOpen,
  Edit2, 
  RotateCcw,
  UploadCloud,
  Home,
  HardDrive
} from 'lucide-react';

const DriveView = ({ onRenameClick }) => {
  const { user } = useAuth();
  const {
    folders,
    files,
    path,
    currentTab,
    searchQuery,
    loading,
    changeFolder,
    uploadFile,
    starFolder,
    starFile,
    trashFolder,
    trashFile,
    deleteFolderPermanently,
    deleteFilePermanently,
    downloadFile,
    storageUsage,
    storageBreakdown,
    stats,
    recentFiles
  } = useDrive();

  const [activeMenu, setActiveMenu] = useState({ type: null, id: null });
  const [dragging, setDragging] = useState(false);
  const menuRef = useRef(null);

  // Close context menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setActiveMenu({ type: null, id: null });
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getFileIcon = (mimeType) => {
    if (mimeType.startsWith('image/')) return <ImageIcon size={18} className="file-icon icon-blue" />;
    if (mimeType.startsWith('video/')) return <Film size={18} className="file-icon icon-red" />;
    if (mimeType.startsWith('audio/')) return <Music size={18} className="file-icon icon-purple" />;
    if (mimeType === 'application/pdf') return <FileText size={18} className="file-icon icon-orange" />;
    if (mimeType.includes('spreadsheet') || mimeType.includes('excel')) return <FileSpreadsheet size={18} className="file-icon icon-green" />;
    if (mimeType.includes('json') || mimeType.includes('javascript') || mimeType.includes('html')) return <FileCode size={18} className="file-icon icon-orange" />;
    return <File size={18} className="file-icon icon-gray" />;
  };

  const formatSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const handleOptionsClick = (e, type, id) => {
    e.stopPropagation();
    if (activeMenu.id === id && activeMenu.type === type) {
      setActiveMenu({ type: null, id: null });
    } else {
      setActiveMenu({ type, id });
    }
  };

  // Drag and drop handlers
  const handleDragOver = (e) => {
    e.preventDefault();
    if (currentTab === 'mydrive') {
      setDragging(true);
    }
  };

  const handleDragLeave = () => {
    setDragging(false);
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    setDragging(false);
    if (currentTab !== 'mydrive') return;
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      for (let i = 0; i < e.dataTransfer.files.length; i++) {
        await uploadFile(e.dataTransfer.files[i]);
      }
    }
  };

  const hasContent = folders.length > 0 || files.length > 0;

  if (currentTab === 'dashboard' && !searchQuery) {
    const LIMIT = 5 * 1024 * 1024 * 1024; // 5 GB
    const breakdownPercent = (val) => {
      return LIMIT > 0 ? (val / LIMIT) * 100 : 0;
    };

    return (
      <div className="drive-content glass-panel">
        <div className="dashboard-header">
          <h2 className="dashboard-title">Welcome back, {user?.name || 'User'}!</h2>
          <p className="dashboard-subtitle">Manage, secure, and organize your files seamlessly</p>
        </div>

        {/* Stats Grid */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-card-icon" style={{ color: '#fbbf24', background: 'rgba(251, 191, 36, 0.1)' }}>
              <Folder size={24} />
            </div>
            <div className="stat-card-info">
              <span className="stat-card-number">{stats.totalFolders || 0}</span>
              <span className="stat-card-label">Folders Created</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-card-icon" style={{ color: '#3b82f6', background: 'rgba(59, 130, 246, 0.1)' }}>
              <File size={24} />
            </div>
            <div className="stat-card-info">
              <span className="stat-card-number">{stats.totalFiles || 0}</span>
              <span className="stat-card-label">Files Uploaded</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-card-icon" style={{ color: '#ef4444', background: 'rgba(239, 68, 68, 0.1)' }}>
              <Star size={24} fill="#ef4444" style={{ color: '#ef4444' }} />
            </div>
            <div className="stat-card-info">
              <span className="stat-card-number">{stats.starredItems || 0}</span>
              <span className="stat-card-label">Starred Items</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-card-icon" style={{ color: '#10b981', background: 'rgba(16, 185, 129, 0.1)' }}>
              <HardDrive size={24} />
            </div>
            <div className="stat-card-info">
              <span className="stat-card-number">{formatSize(storageUsage)}</span>
              <span className="stat-card-label">Storage Used</span>
            </div>
          </div>
        </div>

        {/* Storage Breakdown */}
        <div className="breakdown-card">
          <h4 className="section-title" style={{ marginBottom: '8px' }}>Storage Usage Breakdown</h4>
          <div className="breakdown-progress-multi">
            <div className="breakdown-segment segment-images" style={{ width: `${breakdownPercent(storageBreakdown.images)}%` }} title={`Images: ${formatSize(storageBreakdown.images)}`}></div>
            <div className="breakdown-segment segment-videos" style={{ width: `${breakdownPercent(storageBreakdown.videos)}%` }} title={`Videos: ${formatSize(storageBreakdown.videos)}`}></div>
            <div className="breakdown-segment segment-audio" style={{ width: `${breakdownPercent(storageBreakdown.audio)}%` }} title={`Audio: ${formatSize(storageBreakdown.audio)}`}></div>
            <div className="breakdown-segment segment-docs" style={{ width: `${breakdownPercent(storageBreakdown.documents)}%` }} title={`Documents: ${formatSize(storageBreakdown.documents)}`}></div>
            <div className="breakdown-segment segment-others" style={{ width: `${breakdownPercent(storageBreakdown.others)}%` }} title={`Others: ${formatSize(storageBreakdown.others)}`}></div>
          </div>
          <div className="breakdown-legend">
            <div className="legend-item">
              <div className="legend-dot segment-images"></div>
              <span>Images ({formatSize(storageBreakdown.images)})</span>
            </div>
            <div className="legend-item">
              <div className="legend-dot segment-videos"></div>
              <span>Videos ({formatSize(storageBreakdown.videos)})</span>
            </div>
            <div className="legend-item">
              <div className="legend-dot segment-audio"></div>
              <span>Audio ({formatSize(storageBreakdown.audio)})</span>
            </div>
            <div className="legend-item">
              <div className="legend-dot segment-docs"></div>
              <span>Documents ({formatSize(storageBreakdown.documents)})</span>
            </div>
            <div className="legend-item">
              <div className="legend-dot segment-others"></div>
              <span>Others ({formatSize(storageBreakdown.others)})</span>
            </div>
          </div>
        </div>

        {/* Recent Files */}
        <div>
          <h4 className="section-title">Recent Uploads</h4>
          {recentFiles.length === 0 ? (
            <div className="empty-state" style={{ padding: '30px 0' }}>
              <File size={36} style={{ marginBottom: '10px' }} />
              <p>No files uploaded yet. Navigate to "My Drive" to start uploading files!</p>
            </div>
          ) : (
            <div className="recent-grid">
              {recentFiles.map(file => (
                <div key={file._id} className="recent-card">
                  <div className="recent-card-header">
                    {getFileIcon(file.mimeType)}
                    <button 
                      className="options-btn"
                      onClick={() => downloadFile(file._id, file.name)}
                      title="Download File"
                    >
                      <Download size={14} />
                    </button>
                  </div>
                  <div className="recent-card-title" title={file.name}>{file.name}</div>
                  <div className="recent-card-meta">
                    <span>{formatSize(file.size)}</span>
                    <span>{formatDate(file.updatedAt)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  const hasContent = folders.length > 0 || files.length > 0;

  return (
    <div 
      className="drive-content glass-panel" 
      style={{ position: 'relative' }}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {dragging && (
        <div className="drag-overlay">
          <UploadCloud size={48} style={{ animation: 'spin 1.5s linear infinite' }} />
          <p className="drag-overlay-title">Drop your files here to upload</p>
        </div>
      )}

      {/* Breadcrumbs */}
      <div className="breadcrumbs">
        <span className="breadcrumb-item" onClick={() => changeFolder(null)}>
          <Home size={18} />
          <span>My Drive</span>
        </span>
        
        {path.map((folder, index) => (
          <React.Fragment key={folder._id}>
            <ChevronRight size={16} className="breadcrumb-separator" />
            <span 
              className={`breadcrumb-item ${index === path.length - 1 ? 'active' : ''}`}
              onClick={() => index < path.length - 1 && changeFolder(folder._id)}
            >
              {folder.name}
            </span>
          </React.Fragment>
        ))}
      </div>

      {loading ? (
        <div className="empty-state">
          <RefreshCw size={32} className="spin" style={{ animation: 'spin 1s linear infinite' }} />
          <p style={{ marginTop: '12px' }}>Loading storage contents...</p>
        </div>
      ) : !hasContent ? (
        <div className="empty-state">
          <FolderOpen size={48} />
          <h3 className="empty-state-title">
            {currentTab === 'starred' ? 'No starred items' : currentTab === 'trash' ? 'Trash is empty' : searchQuery ? 'No search results found' : 'This folder is empty'}
          </h3>
          <p>
            {currentTab === 'mydrive' && !searchQuery ? 'Drag and drop files here or click "New" to start uploading.' : 'Items you organize will show up here.'}
          </p>
        </div>
      ) : (
        <>
          {/* Folders Section */}
          {folders.length > 0 && (
            <div>
              <h4 className="section-title">Folders</h4>
              <div className="grid-layout">
                {folders.map(folder => (
                  <div 
                    key={folder._id} 
                    className="folder-card"
                    onDoubleClick={() => changeFolder(folder._id)}
                  >
                    <div className="folder-info">
                      <Folder size={20} className="folder-icon" />
                      <span className="folder-name" title={folder.name}>{folder.name}</span>
                    </div>
                    
                    <div className="actions-cell">
                      <button 
                        className="options-btn"
                        onClick={(e) => handleOptionsClick(e, 'folder', folder._id)}
                      >
                        <MoreVertical size={16} />
                      </button>

                      {activeMenu.type === 'folder' && activeMenu.id === folder._id && (
                        <div className="context-menu" ref={menuRef}>
                          {currentTab !== 'trash' ? (
                            <>
                              <button 
                                className="context-menu-item"
                                onClick={() => {
                                  starFolder(folder._id, !folder.isStarred);
                                  setActiveMenu({ type: null, id: null });
                                }}
                              >
                                <Star size={14} style={{ color: folder.isStarred ? '#fbbf24' : 'inherit' }} />
                                <span>{folder.isStarred ? 'Unstar' : 'Star'}</span>
                              </button>
                              <button 
                                className="context-menu-item"
                                onClick={() => {
                                  onRenameClick('folder', folder._id, folder.name);
                                  setActiveMenu({ type: null, id: null });
                                }}
                              >
                                <Edit2 size={14} />
                                <span>Rename</span>
                              </button>
                              <button 
                                className="context-menu-item delete"
                                onClick={() => {
                                  trashFolder(folder._id, true);
                                  setActiveMenu({ type: null, id: null });
                                }}
                              >
                                <Trash2 size={14} />
                                <span>Move to Trash</span>
                              </button>
                            </>
                          ) : (
                            <>
                              <button 
                                className="context-menu-item"
                                onClick={() => {
                                  trashFolder(folder._id, false);
                                  setActiveMenu({ type: null, id: null });
                                }}
                              >
                                <RotateCcw size={14} />
                                <span>Restore</span>
                              </button>
                              <button 
                                className="context-menu-item delete"
                                onClick={() => {
                                  if (confirm('Permanently delete folder and all its contents? This cannot be undone.')) {
                                    deleteFolderPermanently(folder._id);
                                  }
                                  setActiveMenu({ type: null, id: null });
                                }}
                              >
                                <Trash2 size={14} />
                                <span>Delete Forever</span>
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Files Section */}
          {files.length > 0 && (
            <div style={{ marginTop: '16px' }}>
              <h4 className="section-title">Files</h4>
              <table className="file-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Size</th>
                    <th>Modified</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {files.map(file => (
                    <tr key={file._id} className="file-row">
                      <td>
                        <div className="file-name-cell">
                          {getFileIcon(file.mimeType)}
                          <span title={file.name} style={{ textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap', maxWidth: '300px' }}>
                            {file.name}
                          </span>
                        </div>
                      </td>
                      <td>{formatSize(file.size)}</td>
                      <td>{formatDate(file.updatedAt)}</td>
                      <td>
                        <div className="actions-cell" style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', alignItems: 'center' }}>
                          {currentTab !== 'trash' && (
                            <button 
                              className={`star-btn ${file.isStarred ? 'starred' : ''}`}
                              onClick={() => starFile(file._id, !file.isStarred)}
                            >
                              <Star size={16} fill={file.isStarred ? '#fbbf24' : 'none'} />
                            </button>
                          )}
                          
                          <button 
                            className="options-btn"
                            onClick={(e) => handleOptionsClick(e, 'file', file._id)}
                          >
                            <MoreVertical size={16} />
                          </button>

                          {activeMenu.type === 'file' && activeMenu.id === file._id && (
                            <div className="context-menu" ref={menuRef} style={{ top: 'auto', bottom: '100%', marginBottom: '4px' }}>
                              {currentTab !== 'trash' ? (
                                <>
                                  <button 
                                    className="context-menu-item"
                                    onClick={() => {
                                      downloadFile(file._id, file.name);
                                      setActiveMenu({ type: null, id: null });
                                    }}
                                  >
                                    <Download size={14} />
                                    <span>Download</span>
                                  </button>
                                  <button 
                                    className="context-menu-item"
                                    onClick={() => {
                                      onRenameClick('file', file._id, file.name);
                                      setActiveMenu({ type: null, id: null });
                                    }}
                                  >
                                    <Edit2 size={14} />
                                    <span>Rename</span>
                                  </button>
                                  <button 
                                    className="context-menu-item delete"
                                    onClick={() => {
                                      trashFile(file._id, true);
                                      setActiveMenu({ type: null, id: null });
                                    }}
                                  >
                                    <Trash2 size={14} />
                                    <span>Move to Trash</span>
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button 
                                    className="context-menu-item"
                                    onClick={() => {
                                      trashFile(file._id, false);
                                      setActiveMenu({ type: null, id: null });
                                    }}
                                  >
                                    <RotateCcw size={14} />
                                    <span>Restore</span>
                                  </button>
                                  <button 
                                    className="context-menu-item delete"
                                    onClick={() => {
                                      if (confirm('Permanently delete this file? This cannot be undone.')) {
                                        deleteFilePermanently(file._id);
                                      }
                                      setActiveMenu({ type: null, id: null });
                                    }}
                                  >
                                    <Trash2 size={14} />
                                    <span>Delete Forever</span>
                                  </button>
                                </>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default DriveView;
