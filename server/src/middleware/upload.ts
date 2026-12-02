import multer from "multer";

const storage = multer.memoryStorage();

export const uploadPosterMiddleware = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
}).single("file");

export const uploadCertificateMiddleware = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
}).single("proof");
