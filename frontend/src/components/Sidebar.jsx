import React, { useState, useRef } from 'react';
import { useDrive } from '../context/DriveContext';
import { 
  HardDrive, 
  FolderPlus, 
  Upload, 
  Plus, 
  Star, 
  Trash2, 
  Database,
  Cloud,
  LayoutDashboard
} from 'lucide-react';

const Sidebar = ({ onCreateFolderClick }) => {
  const { 
    currentTab, 
    selectTab, 
    storageUsage, 
    uploadFile 
  } = useDrive();
  
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const fileInputRef = useRef(null);

  const formatStorage = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const STORAGE_LIMIT = 5 * 1024 * 1024 * 1024; // 5 GB default limit
  const storagePercentage = Math.min((storageUsage / STORAGE_LIMIT) * 100, 100);

  const handleFileChange = async (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      await uploadFile(file);
      setDropdownOpen(false);
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current.click();
  };

  return (
    <aside className="app-sidebar glass-panel">
      <div className="sidebar-logo">
        <HardDrive size={28} />
        <span>CloudVault</span>
      </div>

      <div className="new-btn-container">
        <button className="new-btn" onClick={() => setDropdownOpen(!dropdownOpen)}>
          <Plus size={20} />
          <span>New</span>
        </button>

        {dropdownOpen && (
          <div className="new-dropdown">
            <button className="new-dropdown-item" onClick={() => { onCreateFolderClick(); setDropdownOpen(false); }}>
              <FolderPlus size={16} />
              <span>New folder</span>
            </button>
            <button className="new-dropdown-item" onClick={handleUploadClick}>
              <Upload size={16} />
              <span>File upload</span>
            </button>
          </div>
        )}

        <input 
          type="file" 
          ref={fileInputRef} 
          style={{ display: 'none' }} 
          onChange={handleFileChange} 
        />
      </div>

      <ul className="sidebar-nav">
        <li 
          className={`sidebar-nav-item ${currentTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => selectTab('dashboard')}
        >
          <LayoutDashboard size={18} />
          <span>Dashboard</span>
        </li>
        <li 
          className={`sidebar-nav-item ${currentTab === 'mydrive' ? 'active' : ''}`}
          onClick={() => selectTab('mydrive')}
        >
          <Cloud size={18} />
          <span>My Drive</span>
        </li>
        <li 
          className={`sidebar-nav-item ${currentTab === 'starred' ? 'active' : ''}`}
          onClick={() => selectTab('starred')}
        >
          <Star size={18} />
          <span>Starred</span>
        </li>
        <li 
          className={`sidebar-nav-item ${currentTab === 'trash' ? 'active' : ''}`}
          onClick={() => selectTab('trash')}
        >
          <Trash2 size={18} />
          <span>Trash</span>
        </li>
      </ul>

      <div className="sidebar-storage">
        <div className="storage-title">
          <Database size={16} />
          <span>Storage</span>
        </div>
        <div className="storage-bar-bg">
          <div className="storage-bar-fill" style={{ width: `${storagePercentage}%` }}></div>
        </div>
        <div className="storage-info">
          <span>{formatStorage(storageUsage)} used of 5 GB</span>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
