import express from 'express';
import Folder from '../models/Folder.js';
import File from '../models/File.js';
import { auth } from '../middleware/auth.js';
import fs from 'fs';

const router = express.Router();

// Get folders & files under a specific parent folder
// Query param: parent (can be folder ID or 'null' for root)
// Query param: starred (optional, to get all starred files & folders)
// Query param: trashed (optional, to get all trashed files & folders)
router.get('/', auth, async (req, res) => {
  const parentId = req.query.parent === 'null' || !req.query.parent ? null : req.query.parent;
  const isStarred = req.query.starred === 'true';
  const isTrashed = req.query.trashed === 'true';
  const search = req.query.search || '';

  try {
    const userId = req.user._id;

    // Handle search query
    if (search) {
      const searchRegex = new RegExp(search, 'i');
      const folders = await Folder.find({
        owner: userId,
        name: searchRegex,
        isTrashed: false
      });
      const files = await File.find({
        owner: userId,
        name: searchRegex,
        isTrashed: false
      });
      return res.json({ folders, files, path: [] });
    }

    // Handle Starred view
    if (isStarred) {
      const folders = await Folder.find({ owner: userId, isStarred: true, isTrashed: false });
      const files = await File.find({ owner: userId, isStarred: true, isTrashed: false });
      return res.json({ folders, files, path: [] });
    }

    // Handle Trash view
    if (isTrashed) {
      const folders = await Folder.find({ owner: userId, isTrashed: true });
      const files = await File.find({ owner: userId, isTrashed: true });
      return res.json({ folders, files, path: [] });
    }

    // Default: Normal folder navigation
    const folders = await Folder.find({
      owner: userId,
      parent: parentId,
      isTrashed: false
    });

    const files = await File.find({
      owner: userId,
      parent: parentId,
      isTrashed: false
    });

    // Build breadcrumbs path
    let path = [];
    let currentParentId = parentId;
    while (currentParentId) {
      const currentFolder = await Folder.findOne({ _id: currentParentId, owner: userId });
      if (currentFolder) {
        path.unshift({ _id: currentFolder._id, name: currentFolder.name });
        currentParentId = currentFolder.parent;
      } else {
        break;
      }
    }

    res.json({ folders, files, path });
  } catch (error) {
    res.status(500).json({ message: 'Server error retrieving files & folders.', error: error.message });
  }
});

// Create a new folder
router.post('/', auth, async (req, res) => {
  const { name, parent } = req.body;

  if (!name) {
    return res.status(400).json({ message: 'Folder name is required.' });
  }

  const parentId = parent === 'null' || !parent ? null : parent;

  try {
    // If parent is specified, verify it exists and belongs to the user
    if (parentId) {
      const parentFolder = await Folder.findOne({ _id: parentId, owner: req.user._id });
      if (!parentFolder) {
        return res.status(404).json({ message: 'Parent folder not found.' });
      }
    }

    const folder = new Folder({
      name,
      parent: parentId,
      owner: req.user._id,
    });

    await folder.save();
    res.status(201).json(folder);
  } catch (error) {
    res.status(500).json({ message: 'Server error creating folder.', error: error.message });
  }
});

// Helper function to recursively set trash status
const setTrashStatusRecursive = async (folderId, ownerId, isTrashed) => {
  // Update folder itself
  await Folder.updateOne({ _id: folderId, owner: ownerId }, { isTrashed, updatedAt: new Date() });
  
  // Update files in folder
  await File.updateMany({ parent: folderId, owner: ownerId }, { isTrashed, updatedAt: new Date() });

  // Find subfolders
  const subfolders = await Folder.find({ parent: folderId, owner: ownerId });
  for (const sub of subfolders) {
    await setTrashStatusRecursive(sub._id, ownerId, isTrashed);
  }
};

// Helper function to recursively delete folder and its contents from database
const getFilesRecursive = async (folderId, ownerId, filesList = []) => {
  const files = await File.find({ parent: folderId, owner: ownerId });
  filesList.push(...files);

  const subfolders = await Folder.find({ parent: folderId, owner: ownerId });
  for (const sub of subfolders) {
    await getFilesRecursive(sub._id, ownerId, filesList);
  }
  return filesList;
};

const deleteFolderRecursive = async (folderId, ownerId) => {
  await Folder.deleteOne({ _id: folderId, owner: ownerId });
  await File.deleteMany({ parent: folderId, owner: ownerId });

  const subfolders = await Folder.find({ parent: folderId, owner: ownerId });
  for (const sub of subfolders) {
    await deleteFolderRecursive(sub._id, ownerId);
  }
};

// Update folder (rename, star, trash/restore)
router.put('/:id', auth, async (req, res) => {
  const { name, isStarred, isTrashed } = req.body;
  const folderId = req.params.id;

  try {
    const folder = await Folder.findOne({ _id: folderId, owner: req.user._id });
    if (!folder) {
      return res.status(404).json({ message: 'Folder not found.' });
    }

    if (name !== undefined) folder.name = name;
    if (isStarred !== undefined) folder.isStarred = isStarred;
    
    if (isTrashed !== undefined) {
      // Recursively trash/restore all subfolders and files
      await setTrashStatusRecursive(folderId, req.user._id, isTrashed);
      folder.isTrashed = isTrashed;
    }

    folder.updatedAt = new Date();
    await folder.save();

    res.json(folder);
  } catch (error) {
    res.status(500).json({ message: 'Server error updating folder.', error: error.message });
  }
});

// Delete folder permanently
router.delete('/:id', auth, async (req, res) => {
  const folderId = req.params.id;

  try {
    const folder = await Folder.findOne({ _id: folderId, owner: req.user._id });
    if (!folder) {
      return res.status(404).json({ message: 'Folder not found.' });
    }

    // Get all files in this folder structure recursively
    const filesToDelete = await getFilesRecursive(folderId, req.user._id);

    // Delete files from server disk
    filesToDelete.forEach(file => {
      if (fs.existsSync(file.path)) {
        try {
          fs.unlinkSync(file.path);
        } catch (e) {
          console.error(`Failed to delete physical file: ${file.path}`, e);
        }
      }
    });

    // Delete folder and child elements from database recursively
    await deleteFolderRecursive(folderId, req.user._id);

    res.json({ message: 'Folder and all its contents permanently deleted.' });
  } catch (error) {
    res.status(500).json({ message: 'Server error deleting folder.', error: error.message });
  }
});

export default router;
