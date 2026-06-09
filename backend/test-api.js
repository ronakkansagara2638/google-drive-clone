import fs from 'fs';
import path from 'path';

const BASE_URL = 'http://localhost:5000/api';

async function runTests() {
  console.log('🚀 Starting end-to-end API tests for Google Drive clone...');
  
  const testEmail = `test-${Date.now()}@example.com`;
  const testPassword = 'password123';
  const testName = 'Test User';
  let token = '';
  let folderId = '';
  let fileId = '';

  // 1. Register
  try {
    const res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: testName, email: testEmail, password: testPassword })
    });
    const data = await res.json();
    if (res.ok && data.token) {
      token = data.token;
      console.log('✅ User registration successful!');
    } else {
      throw new Error(`Registration failed: ${JSON.stringify(data)}`);
    }
  } catch (err) {
    console.error('❌ Registration test failed:', err.message);
    process.exit(1);
  }

  // 2. Login
  try {
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, password: testPassword })
    });
    const data = await res.json();
    if (res.ok && data.token) {
      console.log('✅ User login successful!');
    } else {
      throw new Error(`Login failed: ${JSON.stringify(data)}`);
    }
  } catch (err) {
    console.error('❌ Login test failed:', err.message);
    process.exit(1);
  }

  // 3. Create folder
  try {
    const res = await fetch(`${BASE_URL}/folders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ name: 'Test Documents Folder' })
    });
    const data = await res.json();
    if (res.ok && data._id) {
      folderId = data._id;
      console.log(`✅ Folder creation successful! ID: ${folderId}`);
    } else {
      throw new Error(`Folder creation failed: ${JSON.stringify(data)}`);
    }
  } catch (err) {
    console.error('❌ Folder creation test failed:', err.message);
    process.exit(1);
  }

  // 4. List folders and files (under root)
  try {
    const res = await fetch(`${BASE_URL}/folders?parent=null`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();
    if (res.ok && data.folders && data.folders.length > 0) {
      console.log('✅ List contents successful! Found created folder.');
    } else {
      throw new Error(`Listing contents failed: ${JSON.stringify(data)}`);
    }
  } catch (err) {
    console.error('❌ List contents test failed:', err.message);
    process.exit(1);
  }

  // 5. Upload mock file
  try {
    // Create a temporary mock file
    const mockFilePath = path.join(process.cwd(), 'mock-file.txt');
    fs.writeFileSync(mockFilePath, 'This is a mock text file content for verifying drive uploads.');

    // Prepare FormData
    const formData = new FormData();
    const fileBlob = new Blob([fs.readFileSync(mockFilePath)], { type: 'text/plain' });
    formData.append('file', fileBlob, 'mock-file.txt');
    formData.append('parent', folderId);

    const res = await fetch(`${BASE_URL}/files/upload`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`
      },
      body: formData
    });
    
    // Clean up local mock file
    fs.unlinkSync(mockFilePath);

    const data = await res.json();
    if (res.ok && data._id) {
      fileId = data._id;
      console.log(`✅ File upload successful! ID: ${fileId}`);
    } else {
      throw new Error(`File upload failed: ${JSON.stringify(data)}`);
    }
  } catch (err) {
    console.error('❌ File upload test failed:', err.message);
    process.exit(1);
  }

  // 6. Download file
  try {
    const res = await fetch(`${BASE_URL}/files/download/${fileId}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (res.ok) {
      const text = await res.text();
      if (text.includes('mock text file content')) {
        console.log('✅ File download and content validation successful!');
      } else {
        throw new Error('Downloaded file content mismatch.');
      }
    } else {
      const errData = await res.json();
      throw new Error(`Download failed: ${JSON.stringify(errData)}`);
    }
  } catch (err) {
    console.error('❌ File download test failed:', err.message);
    process.exit(1);
  }

  // 7. Get storage usage
  try {
    const res = await fetch(`${BASE_URL}/files/storage-usage`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();
    if (res.ok && data.totalSize > 0) {
      console.log(`✅ Storage usage tracking successful! Total size: ${data.totalSize} bytes.`);
    } else {
      throw new Error(`Storage usage call failed: ${JSON.stringify(data)}`);
    }
  } catch (err) {
    console.error('❌ Storage usage test failed:', err.message);
    process.exit(1);
  }

  // 8. Delete file (permanent)
  try {
    const res = await fetch(`${BASE_URL}/files/${fileId}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();
    if (res.ok) {
      console.log('✅ File deletion successful!');
    } else {
      throw new Error(`File deletion failed: ${JSON.stringify(data)}`);
    }
  } catch (err) {
    console.error('❌ File deletion test failed:', err.message);
    process.exit(1);
  }

  // 9. Delete folder (permanent)
  try {
    const res = await fetch(`${BASE_URL}/folders/${folderId}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();
    if (res.ok) {
      console.log('✅ Folder deletion successful!');
    } else {
      throw new Error(`Folder deletion failed: ${JSON.stringify(data)}`);
    }
  } catch (err) {
    console.error('❌ Folder deletion test failed:', err.message);
    process.exit(1);
  }

  console.log('\n🎉 All API verification tests completed successfully!');
}

runTests();
