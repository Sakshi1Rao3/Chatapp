import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { storage } from './firebase';

/**
 * Upload media file to Firebase Storage
 * @param file - File to upload
 * @param path - Storage path (e.g., 'chat-media/chatId/filename')
 * @returns Download URL of the uploaded file
 */
export async function uploadMedia(file: File, path: string): Promise<string> {
  try {
    const storageRef = ref(storage, path);
    const snapshot = await uploadBytes(storageRef, file);
    const downloadURL = await getDownloadURL(snapshot.ref);
    return downloadURL;
  } catch (error) {
    console.error('Media upload error:', error);
    throw error;
  }
}

/**
 * Upload chat media (images, videos, documents)
 * @param file - File to upload
 * @param chatId - Chat ID
 * @param messageId - Message ID
 * @returns Download URL
 */
export async function uploadChatMedia(
  file: File,
  chatId: string,
  messageId: string
): Promise<string> {
  const fileExtension = file.name.split('.').pop();
  const fileName = `${messageId}.${fileExtension}`;
  const path = `chat-media/${chatId}/${fileName}`;
  return uploadMedia(file, path);
}

/**
 * Upload user profile photo
 * @param file - Image file
 * @param userId - User ID
 * @returns Download URL
 */
export async function uploadProfilePhoto(file: File, userId: string): Promise<string> {
  const fileExtension = file.name.split('.').pop();
  const fileName = `profile-${Date.now()}.${fileExtension}`;
  const path = `profile-photos/${userId}/${fileName}`;
  return uploadMedia(file, path);
}

/**
 * Upload group photo
 * @param file - Image file
 * @param groupId - Group ID
 * @returns Download URL
 */
export async function uploadGroupPhoto(file: File, groupId: string): Promise<string> {
  const fileExtension = file.name.split('.').pop();
  const fileName = `group-${Date.now()}.${fileExtension}`;
  const path = `group-photos/${groupId}/${fileName}`;
  return uploadMedia(file, path);
}

/**
 * Delete file from Firebase Storage
 * @param url - Download URL or storage path
 */
export async function deleteMedia(url: string): Promise<void> {
  try {
    const storageRef = ref(storage, url);
    await deleteObject(storageRef);
  } catch (error) {
    console.error('Media deletion error:', error);
    throw error;
  }
}

/**
 * Get file type from file
 * @param file - File object
 * @returns File type (image, video, audio, doc)
 */
export function getFileType(file: File): 'image' | 'video' | 'audio' | 'doc' {
  const type = file.type.split('/')[0];
  
  if (type === 'image') return 'image';
  if (type === 'video') return 'video';
  if (type === 'audio') return 'audio';
  return 'doc';
}

/**
 * Validate file size (max 10MB for images, 50MB for videos, 20MB for others)
 * @param file - File to validate
 * @returns boolean
 */
export function validateFileSize(file: File): boolean {
  const maxSizes = {
    image: 10 * 1024 * 1024, // 10MB
    video: 50 * 1024 * 1024, // 50MB
    audio: 20 * 1024 * 1024, // 20MB
    doc: 20 * 1024 * 1024,   // 20MB
  };

  const fileType = getFileType(file);
  return file.size <= maxSizes[fileType];
}
