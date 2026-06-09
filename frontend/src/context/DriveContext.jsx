import React, { createContext, useState, useEffect, useContext } from 'react';
import { useAuth } from './AuthContext';

const DriveContext = createContext();

export const useDrive = () => useContext(DriveContext);

export const DriveProvider = ({ children }) => {
  const { token } = useAuth();
  const [currentFolderId, setCurrentFolderId] = useState(null);
  const [folders, setFolders] = useState([]);
  const [files, setFiles] = useState([]);
  const [path, setPath] = useState([]);
  const [currentTab, setCurrentTab] = useState('dashboard'); // 'dashboard', 'mydrive', 'starred', 'trash'
  const [searchQuery, setSearchQuery] = useState('');
  const [storageUsage, setStorageUsage] = useState(0);
  const [storageBreakdown, setStorageBreakdown] = useState({ images: 0, videos: 0, audio: 0, documents: 0, others: 0 });
  const [stats, setStats] = useState({ totalFolders: 0, totalFiles: 0, starredItems: 0 });
  const [recentFiles, setRecentFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  const FOLDERS_API = 'http://localhost:5000/api/folders';
  const FILES_API = 'http://localhost:5000/api/files';

  const fetchContents = async () => {
    if (!token) return;
    setLoading(true);
    try {
      let url = `${FOLDERS_API}?parent=${currentFolderId || 'null'}`;
      if (currentTab === 'starred') {
        url = `${FOLDERS_API}?starred=true`;
      } else if (currentTab === 'trash') {
        url = `${FOLDERS_API}?trashed=true`;
      } else if (searchQuery) {
        url = `${FOLDERS_API}?search=${encodeURIComponent(searchQuery)}`;
      }

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setFolders(data.folders || []);
        setFiles(data.files || []);
        setPath(data.path || []);
      }
    } catch (err) {
      console.error('Error fetching drive contents:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchStorageUsage = async () => {
    if (!token) return;
    try {
      // 1. Fetch general usage
      const response = await fetch(`${FILES_API}/storage-usage`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setStorageUsage(data.totalSize || 0);
      }

      // 2. Fetch breakdown & stats
      const breakdownRes = await fetch(`${FILES_API}/storage-breakdown`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (breakdownRes.ok) {
        const data = await breakdownRes.json();
        setStorageBreakdown(data.breakdown || { images: 0, videos: 0, audio: 0, documents: 0, others: 0 });
        setStats(data.stats || { totalFolders: 0, totalFiles: 0, starredItems: 0 });
      }

      // 3. Fetch recent files
      const recentRes = await fetch(`${FILES_API}/recent`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (recentRes.ok) {
        const data = await recentRes.json();
        setRecentFiles(data || []);
      }
    } catch (err) {
      console.error('Error fetching storage usage & dashboard stats:', err);
    }
  };

  useEffect(() => {
    fetchContents();
    fetchStorageUsage();
  }, [token, currentFolderId, currentTab, searchQuery]);

  const changeFolder = (folderId) => {
    setSearchQuery('');
    setCurrentTab('mydrive');
    setCurrentFolderId(folderId);
  };

  const selectTab = (tab) => {
    setSearchQuery('');
    setCurrentFolderId(null);
    setCurrentTab(tab);
  };

  const createFolder = async (name) => {
    if (!token) return false;
    try {
      const response = await fetch(FOLDERS_API, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name,
          parent: currentFolderId
        })
      });
      if (response.ok) {
        fetchContents();
        return true;
      }
      return false;
    } catch (err) {
      console.error('Error creating folder:', err);
      return false;
    }
  };

  const uploadFile = async (fileObject) => {
    if (!token) return false;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', fileObject);
      if (currentFolderId) {
        formData.append('parent', currentFolderId);
      }

      const response = await fetch(`${FILES_API}/upload`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (response.ok) {
        fetchContents();
        fetchStorageUsage();
        return true;
      }
      return false;
    } catch (err) {
      console.error('Error uploading file:', err);
      return false;
    } finally {
      setUploading(false);
    }
  };

  const renameFolder = async (id, name) => {
    if (!token) return false;
    try {
      const response = await fetch(`${FOLDERS_API}/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name })
      });
      if (response.ok) {
        fetchContents();
        return true;
      }
      return false;
    } catch (err) {
      console.error('Error renaming folder:', err);
      return false;
    }
  };

  const renameFile = async (id, name) => {
    if (!token) return false;
    try {
      const response = await fetch(`${FILES_API}/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name })
      });
      if (response.ok) {
        fetchContents();
        return true;
      }
      return false;
    } catch (err) {
      console.error('Error renaming file:', err);
      return false;
    }
  };

  const starFolder = async (id, isStarred) => {
    if (!token) return false;
    try {
      const response = await fetch(`${FOLDERS_API}/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ isStarred })
      });
      if (response.ok) {
        fetchContents();
        return true;
      }
      return false;
    } catch (err) {
      console.error('Error starring folder:', err);
      return false;
    }
  };

  const starFile = async (id, isStarred) => {
    if (!token) return false;
    try {
      const response = await fetch(`${FILES_API}/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ isStarred })
      });
      if (response.ok) {
        fetchContents();
        return true;
      }
      return false;
    } catch (err) {
      console.error('Error starring file:', err);
      return false;
    }
  };

  const trashFolder = async (id, isTrashed = true) => {
    if (!token) return false;
    try {
      const response = await fetch(`${FOLDERS_API}/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ isTrashed })
      });
      if (response.ok) {
        fetchContents();
        fetchStorageUsage();
        return true;
      }
      return false;
    } catch (err) {
      console.error('Error trashing folder:', err);
      return false;
    }
  };

  const trashFile = async (id, isTrashed = true) => {
    if (!token) return false;
    try {
      const response = await fetch(`${FILES_API}/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ isTrashed })
      });
      if (response.ok) {
        fetchContents();
        fetchStorageUsage();
        return true;
      }
      return false;
    } catch (err) {
      console.error('Error trashing file:', err);
      return false;
    }
  };

  const deleteFolderPermanently = async (id) => {
    if (!token) return false;
    try {
      const response = await fetch(`${FOLDERS_API}/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        fetchContents();
        fetchStorageUsage();
        return true;
      }
      return false;
    } catch (err) {
      console.error('Error permanently deleting folder:', err);
      return false;
    }
  };

  const deleteFilePermanently = async (id) => {
    if (!token) return false;
    try {
      const response = await fetch(`${FILES_API}/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        fetchContents();
        fetchStorageUsage();
        return true;
      }
      return false;
    } catch (err) {
      console.error('Error permanently deleting file:', err);
      return false;
    }
  };

  const downloadFile = async (id, fileName) => {
    if (!token) return;
    try {
      const response = await fetch(`${FILES_API}/download/${id}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
      }
    } catch (err) {
      console.error('Error downloading file:', err);
    }
  };

  return (
    <DriveContext.Provider value={{
      currentFolderId,
      folders,
      files,
      path,
      currentTab,
      searchQuery,
      storageUsage,
      storageBreakdown,
      stats,
      recentFiles,
      loading,
      uploading,
      changeFolder,
      selectTab,
      setSearchQuery,
      createFolder,
      uploadFile,
      renameFolder,
      renameFile,
      starFolder,
      starFile,
      trashFolder,
      trashFile,
      deleteFolderPermanently,
      deleteFilePermanently,
      downloadFile,
      refreshContents: fetchContents
    }}>
      {children}
    </DriveContext.Provider>
  );
};
