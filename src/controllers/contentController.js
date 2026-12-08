import { getContent, saveContent } from '../services/contentService.js';
import { removeUpload, fileUrl } from '../middleware/upload.js';

export const getAdminContent = async (_req, res) => res.json({ success: true, content: await getContent() });
export const updateContent = async (req, res) => res.json({ success: true, content: await saveContent(req.body) });

// Upload an image for logo / hero / about; returns url, the client then saves it into content.
export async function uploadImage(req, res) {
  if (!req.file) return res.status(400).json({ success: false, message: 'Image file required' });
  const target = req.params.target; // logo | hero | about
  if (!['logo', 'hero', 'about'].includes(target)) { removeUpload(fileUrl(req.file)); return res.status(404).json({ success: false, message: 'Unknown target' }); }
  const content = await getContent();
  const map = { logo: ['brand', 'logo'], hero: ['hero', 'image'], about: ['about', 'image'] };
  const [section, key] = map[target];
  removeUpload(content[section][key]);
  const url = fileUrl(req.file);
  res.json({ success: true, content: await saveContent({ [section]: { [key]: url } }), url });
}
