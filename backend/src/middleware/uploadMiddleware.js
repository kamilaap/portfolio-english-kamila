import multer from "multer";
import path from "path";

const allowedExtensions = [
  ".pdf", ".doc", ".docx", ".jpg", ".jpeg", ".png", ".webp", ".gif",
];

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();

  if (allowedExtensions.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error("File type is not supported."));
  }
};

const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits: {
    files: 10,
    fileSize: 4 * 1024 * 1024,
  },
});

export default upload;