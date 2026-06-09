import express from 'express';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import File from '../models/File.js';
import Folder from '../models/Folder.js';
import { auth } from '../middleware/auth.js';

const router = express.Router();

// Configure Multer
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = process.env.UPLOAD_DIR || 'uploads';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 100 * 1024 * 1024 } // 100MB file size limit
});

// Upload file endpoint
router.post('/upload', auth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded.' });
    }

    const { parent } = req.body;
    const parentId = parent === 'null' || !parent ? null : parent;

    // If parent is specified, verify it exists and belongs to the user
    if (parentId) {
      const parentFolder = await Folder.findOne({ _id: parentId, owner: req.user._id });
      if (!parentFolder) {
        // Clean up the uploaded file if parent folder isn't valid
        fs.unlinkSync(req.file.path);
        return res.status(404).json({ message: 'Parent folder not found.' });
      }
    }

    const file = new File({
      name: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size,
      path: req.file.path,
      parent: parentId,
      owner: req.user._id,
    });

    await file.save();
    res.status(201).json(file);
  } catch (error) {
    // Cleanup physical file on failure
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ message: 'Server error during file upload.', error: error.message });
  }
});

// Download file endpoint
router.get('/download/:id', auth, async (req, res) => {
  try {
    const file = await File.findOne({ _id: req.params.id, owner: req.user._id });
    if (!file) {
      return res.status(404).json({ message: 'File not found.' });
    }

    if (!fs.existsSync(file.path)) {
      return res.status(404).json({ message: 'Physical file not found on server.' });
    }

    res.download(file.path, file.name);
  } catch (error) {
    res.status(500).json({ message: 'Server error during download.', error: error.message });
  }
});

// Get 4 most recently modified files
router.get('/recent', auth, async (req, res) => {
  try {
    const files = await File.find({ owner: req.user._id, isTrashed: false })
      .sort({ updatedAt: -1 })
      .limit(4);
    res.json(files);
  } catch (error) {
    res.status(500).json({ message: 'Server error retrieving recent files.', error: error.message });
  }
});

// Get total storage usage
router.get('/storage-usage', auth, async (req, res) => {
  try {
    const files = await File.find({ owner: req.user._id });
    const totalSize = files.reduce((acc, file) => acc + file.size, 0);
    res.json({ totalSize });
  } catch (error) {
    res.status(500).json({ message: 'Server error calculating storage usage.', error: error.message });
  }
});

// Get storage breakdown by category and general stats
router.get('/storage-breakdown', auth, async (req, res) => {
  try {
    const files = await File.find({ owner: req.user._id });
    
    let images = 0;
    let videos = 0;
    let audio = 0;
    let documents = 0;
    let others = 0;

    files.forEach(file => {
      const mime = file.mimeType.toLowerCase();
      if (mime.startsWith('image/')) {
        images += file.size;
      } else if (mime.startsWith('video/')) {
        videos += file.size;
      } else if (mime.startsWith('audio/')) {
        audio += file.size;
      } else if (
        mime.includes('pdf') || 
        mime.includes('text') || 
        mime.includes('document') || 
        mime.includes('sheet') || 
        mime.includes('excel') || 
        mime.includes('word') || 
        mime.includes('presentation') ||
        mime.includes('powerpoint')
      ) {
        documents += file.size;
      } else {
        others += file.size;
      }
    });

    const totalFolders = await Folder.countDocuments({ owner: req.user._id, isTrashed: false });
    const totalFiles = files.filter(f => !f.isTrashed).length;
    const starredItems = files.filter(f => f.isStarred && !f.isTrashed).length + await Folder.countDocuments({ owner: req.user._id, isStarred: true, isTrashed: false });

    res.json({
      breakdown: { images, videos, audio, documents, others },
      stats: { totalFolders, totalFiles, starredItems }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error calculating storage breakdown.', error: error.message });
  }
});

// Update file properties (rename, star, trash/restore)
router.put('/:id', auth, async (req, res) => {
  const { name, isStarred, isTrashed } = req.body;

  try {
    const file = await File.findOne({ _id: req.params.id, owner: req.user._id });
    if (!file) {
      return res.status(404).json({ message: 'File not found.' });
    }

    if (name !== undefined) file.name = name;
    if (isStarred !== undefined) file.isStarred = isStarred;
    if (isTrashed !== undefined) file.isTrashed = isTrashed;

    file.updatedAt = new Date();
    await file.save();

    res.json(file);
  } catch (error) {
    res.status(500).json({ message: 'Server error updating file.', error: error.message });
  }
});

// Delete file permanently
router.delete('/:id', auth, async (req, res) => {
  try {
    const file = await File.findOne({ _id: req.params.id, owner: req.user._id });
    if (!file) {
      return res.status(404).json({ message: 'File not found.' });
    }

    // Delete file from disk
    if (fs.existsSync(file.path)) {
      fs.unlinkSync(file.path);
    }

    await File.deleteOne({ _id: file._id });
    res.json({ message: 'File permanently deleted.' });
  } catch (error) {
    res.status(500).json({ message: 'Server error deleting file.', error: error.message });
  }
});

export default router;
