const multer = require('multer');
const path = require('path');
const fs = require('fs');
const cloudinary = require('cloudinary').v2;
const logger = require('../utils/logger');

const SENSITIVE_LOG_FIELD = /authorization|auth|cookie|password|username|api[_-]?key|api[_-]?secret|signature|token|credential|file|buffer|source/i;
const REDACTED = '[REDACTED]';

const sanitizeCloudinaryLogValue = (value, fieldName = '') => {
  if (SENSITIVE_LOG_FIELD.test(fieldName)) return REDACTED;
  if (Buffer.isBuffer(value)) return '[binary data omitted]';
  if (typeof value === 'string') {
    return [process.env.CLOUDINARY_API_KEY, process.env.CLOUDINARY_API_SECRET]
      .filter((secret) => typeof secret === 'string' && secret.length >= 8)
      .reduce((safeValue, secret) => safeValue.split(secret).join(REDACTED), value);
  }
  if (Array.isArray(value)) {
    return value.map((entry) => sanitizeCloudinaryLogValue(entry));
  }
  if (value && typeof value === 'object') {
    return Object.entries(value).reduce((safeObject, [key, entry]) => {
      safeObject[key] = sanitizeCloudinaryLogValue(entry, key);
      return safeObject;
    }, {});
  }
  return value;
};

const getResponseHeader = (headers, name) => {
  if (typeof headers?.get === 'function') return headers.get(name);
  const key = Object.keys(headers || {}).find((headerName) => headerName.toLowerCase() === name.toLowerCase());
  return key ? headers[key] : null;
};

const getUploadFileDiagnostics = (file) => {
  let stat = null;
  let statError = null;
  if (file?.path) {
    try {
      stat = fs.statSync(file.path);
    } catch (error) {
      statError = error.code || error.name || 'File metadata unavailable';
    }
  }
  return {
    inputSource: file?.path ? 'disk-path' : Buffer.isBuffer(file?.buffer) ? 'buffer' : 'unknown',
    fileExists: Boolean(stat?.isFile()),
    fileSizeBytes: stat?.size ?? file?.size ?? null,
    mimeType: file?.mimetype || null,
    extension: path.extname(file?.originalname || file?.path || '').toLowerCase() || null,
    bufferProvided: Buffer.isBuffer(file?.buffer),
    fileStatError: statError
  };
};

const getCloudinaryFailureDiagnostics = (error, file, uploadOptions) => {
  const response = error?.response || error?.httpResponse || error?.res;
  const headers = response?.headers || error?.headers || error?.responseHeaders || null;
  const responseBody = response?.data ?? response?.body ?? error?.responseBody ?? error?.body ?? null;
  const xCldError = getResponseHeader(headers, 'x-cld-error') || error?.xCldError || null;

  return {
    cloudinaryError: {
      message: sanitizeCloudinaryLogValue(error?.message),
      http_code: error?.http_code ?? response?.statusCode ?? response?.status ?? null,
      name: error?.name || null,
      nestedMessage: sanitizeCloudinaryLogValue(error?.error?.message ?? null),
      nestedError: sanitizeCloudinaryLogValue(error?.error ?? null)
    },
    cloudinaryResponse: {
      available: Boolean(response || headers || responseBody !== null),
      source: response || headers || responseBody !== null ? 'error-object' : 'not-exposed-by-sdk',
      statusCode: response?.statusCode ?? response?.status ?? error?.http_code ?? null,
      statusMessage: response?.statusMessage ?? response?.statusText ?? null,
      headersAvailable: Boolean(headers),
      headers: sanitizeCloudinaryLogValue(headers),
      bodyAvailable: responseBody !== null,
      body: sanitizeCloudinaryLogValue(responseBody),
      xCldError: sanitizeCloudinaryLogValue(xCldError)
    },
    upload: {
      authentication: 'signed',
      uploadPresetConfigured: Boolean(uploadOptions.upload_preset),
      resourceType: uploadOptions.resource_type,
      folder: uploadOptions.folder,
      transformation: uploadOptions.transformation,
      file: getUploadFileDiagnostics(file)
    }
  };
};

// Local uploads directory initialization
const localUploadsDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(localUploadsDir)) {
  fs.mkdirSync(localUploadsDir, { recursive: true });
}

const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
const useCloudinaryMock = process.env.USE_CLOUDINARY_MOCK === 'true' ||
                          !cloudName ||
                          cloudName.toLowerCase() === 'untitled' ||
                          !process.env.CLOUDINARY_API_KEY || 
                          !process.env.CLOUDINARY_API_SECRET;

if (!useCloudinaryMock) {
  cloudinary.config({
    cloud_name: cloudName,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
  });
} else if (process.env.NODE_ENV === 'production') {
  logger.error(
    'PROD WARNING: Cloudinary in Simulation Mode. Render disk is ephemeral — ' +
    'uploads WILL disappear on every redeploy. Set USE_CLOUDINARY_MOCK=false ' +
    'and provide real CLOUDINARY_* credentials.'
  );
} else {
  logger.warn('Running Cloudinary in Simulation Mode (Local Disk Uploads Fallback)');
}

// Set up Multer memory or disk storage depending on Cloudinary presence
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, localUploadsDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const filetypes = /jpeg|jpg|png|pdf|csv|xlsx/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);

    if (mimetype || extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only images, PDFs, or CSV spreadsheets are allowed'));
    }
  }
});

// Cloudinary blocks PDF/ZIP delivery from `/image/upload/` by default. Documents
// must be uploaded as `raw` so they're served via `/raw/upload/` instead.
const RAW_EXTENSIONS = ['.pdf', '.csv', '.xlsx', '.xls', '.doc', '.docx', '.txt', '.zip'];
const uploadsDir = localUploadsDir;

const pickResourceType = (file) => {
  const ext = path.extname(file.originalname || file.filename || '').toLowerCase();
  if (RAW_EXTENSIONS.includes(ext)) return 'raw';
  return 'image';
};

const deleteStoredFile = async (fileUrl, req) => {
  if (!fileUrl || typeof fileUrl !== 'string') return false;

  const localServeUrl = () => {
    if (process.env.BACKEND_URL) return process.env.BACKEND_URL;
    if (req) return `${req.protocol}://${req.get('host')}`;
    return `http://localhost:${process.env.PORT || 5000}`;
  };

  try {
    const baseUrl = localServeUrl();
    if (fileUrl.startsWith(baseUrl + '/uploads/')) {
      const relativePath = decodeURIComponent(fileUrl.slice((baseUrl + '/uploads/').length));
      const absolutePath = path.resolve(uploadsDir, relativePath);
      if (absolutePath.startsWith(path.resolve(uploadsDir))) {
        if (fs.existsSync(absolutePath)) fs.unlinkSync(absolutePath);
        return true;
      }
      return false;
    }

    const parsed = new URL(fileUrl);
    if (!parsed.hostname.includes('cloudinary.com')) return false;

    const parts = parsed.pathname.split('/').filter(Boolean);
    const uploadIndex = parts.indexOf('upload');
    if (uploadIndex === -1 || uploadIndex === 0) return false;

    const resourceType = parts[uploadIndex - 1] === 'raw' ? 'raw' : 'image';
    const publicPath = parts.slice(uploadIndex + 1).join('/').replace(/^v\d+\//, '').replace(/\.[^.]+$/, '');
    if (!publicPath) return false;

    const result = await cloudinary.uploader.destroy(publicPath, { resource_type: resourceType });
    return result?.result === 'ok' || result?.result === 'not found';
  } catch (error) {
    logger.warn('Failed to delete stored file %s: %O', fileUrl, error);
    return false;
  }
};

/**
 * Upload a file to Cloudinary (or fallback to local server path)
 * @param {Object} file - Express multer file object
 * @param {Object} [req] - Express request, used to derive a reachable
 *   public URL when BACKEND_URL isn't set (e.g. mock mode on Render).
 * @returns {Promise<string>} - The file URL
 */
const uploadToCloudinary = async (file, req) => {
  const localServeUrl = () => {
    if (process.env.BACKEND_URL) return process.env.BACKEND_URL;
    if (req) return `${req.protocol}://${req.get('host')}`;
    return `http://localhost:${process.env.PORT || 5000}`;
  };

  if (useCloudinaryMock) {
    // Return local asset URL (express serves the /uploads route)
    return `${localServeUrl()}/uploads/${file.filename}`;
  }

  const resourceType = pickResourceType(file);

  try {
    const result = await cloudinary.uploader.upload(file.path, {
      folder: 'lakshyaco-platform',
      resource_type: resourceType,
      // For raw assets keep original filename + extension so the browser
      // recognises the MIME type when downloading.
      use_filename: resourceType === 'raw',
      unique_filename: true
    });
    // clean up local file after uploading to Cloudinary
    if (fs.existsSync(file.path)) {
      fs.unlinkSync(file.path);
    }
    return result.secure_url;
  } catch (error) {
    logger.error('Cloudinary upload error: %O', error);
    if (process.env.NODE_ENV === 'production') {
      logger.error(
        'PROD WARNING: Falling back to local disk for upload — ' +
        'this file will be lost on next Render redeploy. Fix Cloudinary credentials.'
      );
    }
    return `${localServeUrl()}/uploads/${file.filename}`;
  }
};

/**
 * Upload a gallery image and keep Cloudinary's public ID alongside its URL.
 * Unlike the legacy generic uploader, event galleries must fail closed in
 * production instead of silently saving assets to Render's ephemeral disk.
 */
const uploadImageAsset = async (file, req, folder = 'lakshyaco/events') => {
  const localServeUrl = () => {
    if (process.env.BACKEND_URL) return process.env.BACKEND_URL;
    if (req) return `${req.protocol}://${req.get('host')}`;
    return `http://localhost:${process.env.PORT || 5000}`;
  };

  if (useCloudinaryMock) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Cloudinary is required for event gallery uploads in production');
    }
    const eventUploadsDir = path.join(localUploadsDir, 'events');
    fs.mkdirSync(eventUploadsDir, { recursive: true });
    const destination = path.join(eventUploadsDir, file.filename);
    fs.renameSync(file.path, destination);
    return {
      url: `${localServeUrl()}/uploads/events/${file.filename}`,
      publicId: null
    };
  }

  const uploadOptions = {
    folder,
    resource_type: 'image',
    transformation: [
      { width: 2000, height: 2000, crop: 'limit' },
      { quality: 'auto' }
    ]
  };

  try {
    const result = await cloudinary.uploader.upload(file.path, uploadOptions);
    if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
    return { url: result.secure_url, publicId: result.public_id };
  } catch (error) {
    logger.error('Cloudinary event image upload failed', getCloudinaryFailureDiagnostics(error, file, uploadOptions));
    throw error;
  }
};

// The gallery controller passes IDs read from its own event document. Restrict
// deletion to this feature's Cloudinary folder as an additional safety check.
const deleteImageAsset = async (asset) => {
  const publicId = typeof asset === 'string' ? asset : asset?.publicId;
  if (publicId && typeof publicId === 'string' && publicId.startsWith('lakshyaco/events/')) {
    if (useCloudinaryMock) return false;
    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: 'image',
      invalidate: true
    });
    return result?.result === 'ok' || result?.result === 'not found';
  }

  // Local assets are only used for development; production refuses gallery
  // uploads unless Cloudinary is configured. Restrict cleanup to /uploads/events.
  if (!useCloudinaryMock || process.env.NODE_ENV === 'production' || !asset?.url) return false;
  try {
    const parsed = new URL(asset.url);
    const prefix = '/uploads/events/';
    if (!parsed.pathname.startsWith(prefix)) return false;
    const relativePath = decodeURIComponent(parsed.pathname.slice('/uploads/'.length));
    const absolutePath = path.resolve(localUploadsDir, relativePath);
    const uploadsRoot = path.resolve(localUploadsDir) + path.sep;
    if (!absolutePath.startsWith(uploadsRoot)) return false;
    if (fs.existsSync(absolutePath)) fs.unlinkSync(absolutePath);
    return true;
  } catch {
    return false;
  }
};

module.exports = {
  upload,
  uploadToCloudinary,
  uploadImageAsset,
  deleteImageAsset,
  deleteStoredFile
};
