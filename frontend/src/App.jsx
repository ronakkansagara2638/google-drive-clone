import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DriveProvider, useDrive } from './context/DriveContext';
import AuthForm from './components/AuthForm';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import DriveView from './components/DriveView';
import './App.css';

const DriveApp = () => {
  const { user, loading: authLoading } = useAuth();
  const { 
    createFolder, 
    renameFolder, 
    renameFile, 
    uploading 
  } = useDrive();

  // Modals state
  const [folderModalOpen, setFolderModalOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  
  const [renameModalOpen, setRenameModalOpen] = useState(false);
  const [renameItem, setRenameItem] = useState({ type: null, id: null, name: '' });

  const handleCreateFolder = async (e) => {
    e.preventDefault();
    if (newFolderName.trim()) {
      const success = await createFolder(newFolderName.trim());
      if (success) {
        setNewFolderName('');
        setFolderModalOpen(false);
      }
    }
  };

  const handleRenameClick = (type, id, currentName) => {
    setRenameItem({ type, id, name: currentName });
    setRenameModalOpen(true);
  };

  const handleRenameSave = async (e) => {
    e.preventDefault();
    if (renameItem.name.trim()) {
      let success = false;
      if (renameItem.type === 'folder') {
        success = await renameFolder(renameItem.id, renameItem.name.trim());
      } else {
        success = await renameFile(renameItem.id, renameItem.name.trim());
      }
      if (success) {
        setRenameModalOpen(false);
        setRenameItem({ type: null, id: null, name: '' });
      }
    }
  };

  if (authLoading) {
    return (
      <div className="auth-wrapper">
        <div className="empty-state">
          <div className="upload-spinner" style={{ width: '40px', height: '40px' }}></div>
          <p style={{ marginTop: '16px', fontWeight: '500' }}>Authenticating your session...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthForm />;
  }

  return (
    <div className="app-container">
      <Sidebar onCreateFolderClick={() => setFolderModalOpen(true)} />
      
      <main className="main-pane">
        <Navbar />
        <DriveView onRenameClick={handleRenameClick} />
      </main>

      {/* Uploading Notification */}
      {uploading && (
        <div className="upload-progress-panel glass-panel">
          <div className="upload-spinner"></div>
          <span style={{ fontSize: '14px', fontWeight: '500' }}>Uploading file(s)...</span>
        </div>
      )}

      {/* Create Folder Modal */}
      {folderModalOpen && (
        <div className="modal-overlay">
          <form className="modal-content glass-panel" onSubmit={handleCreateFolder}>
            <h3 className="modal-title">New folder</h3>
            <input 
              type="text" 
              className="form-input" 
              placeholder="Untitled folder"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              autoFocus
              required
            />
            <div className="modal-buttons">
              <button 
                type="button" 
                className="btn-secondary" 
                onClick={() => { setFolderModalOpen(false); setNewFolderName(''); }}
              >
                Cancel
              </button>
              <button type="submit" className="btn-primary">
                Create
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Rename Modal */}
      {renameModalOpen && (
        <div className="modal-overlay">
          <form className="modal-content glass-panel" onSubmit={handleRenameSave}>
            <h3 className="modal-title">Rename item</h3>
            <input 
              type="text" 
              className="form-input" 
              value={renameItem.name}
              onChange={(e) => setRenameItem({ ...renameItem, name: e.target.value })}
              autoFocus
              required
            />
            <div className="modal-buttons">
              <button 
                type="button" 
                className="btn-secondary" 
                onClick={() => { setRenameModalOpen(false); setRenameItem({ type: null, id: null, name: '' }); }}
              >
                Cancel
              </button>
              <button type="submit" className="btn-primary">
                Save
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <DriveProvider>
        <DriveApp />
      </DriveProvider>
    </AuthProvider>
  );
}

export default App;
