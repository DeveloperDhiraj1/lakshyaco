const fs = require('fs');
const os = require('os');
const path = require('path');

jest.mock('cloudinary', () => ({
  v2: {
    config: jest.fn(),
    uploader: {
      upload: jest.fn(),
      destroy: jest.fn()
    }
  }
}));

const cloudinary = require('cloudinary').v2;
const logger = require('../src/utils/logger');

const originalEnv = {
  USE_CLOUDINARY_MOCK: process.env.USE_CLOUDINARY_MOCK,
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET
};

process.env.USE_CLOUDINARY_MOCK = 'false';
process.env.CLOUDINARY_CLOUD_NAME = 'test-cloud';
process.env.CLOUDINARY_API_KEY = 'test-api-key-123';
process.env.CLOUDINARY_API_SECRET = 'test-api-secret-123';

const { uploadImageAsset } = require('../src/services/upload.service');

describe('Cloudinary event upload diagnostics', () => {
  let tempDirectory;
  let filePath;
  let errorLogger;

  beforeEach(() => {
    jest.clearAllMocks();
    tempDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'lakshyaco-upload-test-'));
    filePath = path.join(tempDirectory, 'cover.webp');
    fs.writeFileSync(filePath, 'private image file contents');
    errorLogger = jest.spyOn(logger, 'error').mockImplementation(() => logger);
  });

  afterEach(() => {
    errorLogger.mockRestore();
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    if (fs.existsSync(tempDirectory)) fs.rmdirSync(tempDirectory);
  });

  afterAll(() => {
    Object.entries(originalEnv).forEach(([key, value]) => {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    });
  });

  it('logs sanitized Cloudinary response details and rethrows the original error', async () => {
    const originalError = Object.assign(
      new Error('Server returned unexpected status code - 403'),
      {
        name: 'UnexpectedResponse',
        http_code: 403,
        error: {
          message: 'Provider rejected upload',
          api_secret: 'nested-secret'
        },
        response: {
          statusCode: 403,
          statusMessage: 'Forbidden',
          headers: {
            'X-Cld-Error': 'Upload denied by Cloudinary',
            Authorization: 'Bearer private-auth-token',
            'Set-Cookie': 'session=private-cookie',
            'Content-Type': 'application/json'
          },
          data: {
            error: { message: 'Provider rejected upload' },
            api_key: 'private-api-key',
            api_secret: 'private-api-secret',
            file: 'private image file contents'
          }
        }
      }
    );
    cloudinary.uploader.upload.mockRejectedValue(originalError);

    const file = {
      path: filePath,
      filename: 'cover.webp',
      originalname: 'cover.webp',
      mimetype: 'image/webp',
      size: Buffer.byteLength('private image file contents')
    };

    await expect(uploadImageAsset(file, null)).rejects.toBe(originalError);

    const [, diagnostics] = errorLogger.mock.calls[0];
    expect(diagnostics.cloudinaryError).toMatchObject({
      message: 'Server returned unexpected status code - 403',
      http_code: 403,
      name: 'UnexpectedResponse',
      nestedMessage: 'Provider rejected upload'
    });
    expect(diagnostics.cloudinaryResponse.xCldError).toBe('Upload denied by Cloudinary');
    expect(diagnostics.cloudinaryResponse.headers.Authorization).toBe('[REDACTED]');
    expect(diagnostics.cloudinaryResponse.headers['Set-Cookie']).toBe('[REDACTED]');
    expect(diagnostics.cloudinaryResponse.body.api_secret).toBe('[REDACTED]');
    expect(diagnostics.upload).toMatchObject({
      authentication: 'signed',
      uploadPresetConfigured: false,
      resourceType: 'image',
      file: {
        inputSource: 'disk-path',
        fileExists: true,
        mimeType: 'image/webp',
        extension: '.webp',
        bufferProvided: false
      }
    });

    const [, uploadOptions] = cloudinary.uploader.upload.mock.calls[0];
    expect(uploadOptions).toMatchObject({
      folder: 'lakshyaco/events',
      resource_type: 'image'
    });
    expect(uploadOptions).not.toHaveProperty('upload_preset');

    const serializedDiagnostics = JSON.stringify(diagnostics);
    expect(serializedDiagnostics).not.toContain('private image file contents');
    expect(serializedDiagnostics).not.toContain('private-api-secret');
    expect(serializedDiagnostics).not.toContain('private-auth-token');
    expect(serializedDiagnostics).not.toContain('private-cookie');
    expect(serializedDiagnostics).not.toContain('test-api-secret-123');
  });

  it('records when the SDK does not expose a 403 response and preserves its error', async () => {
    const originalError = Object.assign(
      new Error('Server returned unexpected status code - 403'),
      { name: 'UnexpectedResponse', http_code: 403 }
    );
    cloudinary.uploader.upload.mockRejectedValue(originalError);

    await expect(uploadImageAsset({
      path: filePath,
      filename: 'cover.webp',
      originalname: 'cover.webp',
      mimetype: 'image/webp'
    }, null)).rejects.toBe(originalError);

    const [, diagnostics] = errorLogger.mock.calls[0];
    expect(diagnostics.cloudinaryError).toMatchObject({
      message: 'Server returned unexpected status code - 403',
      http_code: 403,
      name: 'UnexpectedResponse'
    });
    expect(diagnostics.cloudinaryResponse).toMatchObject({
      available: false,
      source: 'not-exposed-by-sdk',
      headersAvailable: false,
      bodyAvailable: false,
      xCldError: null
    });
  });
});
