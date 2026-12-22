import multer from 'multer';
import { UPLOAD_LIMITS } from '../config/constants.js';
import ApiError from '../utils/ApiError.js';

function createUploader(allowedMimeTypes) {
  return multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: UPLOAD_LIMITS.MAX_FILE_SIZE_BYTES,
    },
    fileFilter: (req, file, cb) => {
      if (!allowedMimeTypes.includes(file.mimetype)) {
        return cb(
          new ApiError(
            400,
            `Invalid file type "${file.mimetype}". Allowed types: ${allowedMimeTypes.join(', ')}`
          )
        );
      }
      return cb(null, true);
    },
  });
}

export const foodImageUpload = createUploader(UPLOAD_LIMITS.FOOD_IMAGE_MIME_TYPES);
export const verificationDocUpload = createUploader(UPLOAD_LIMITS.VERIFICATION_DOC_MIME_TYPES);
