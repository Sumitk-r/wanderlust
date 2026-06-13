const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const multer = require("multer");
const path = require("path");

const hasCloudinaryConfig = process.env.CLOUD_NAME && process.env.CLOUD_API_KEY && process.env.CLOUD_API_SECRET;

if (hasCloudinaryConfig) {
    cloudinary.config({
        cloud_name: process.env.CLOUD_NAME,
        api_key: process.env.CLOUD_API_KEY,
        api_secret: process.env.CLOUD_API_SECRET
    });
}

const storage = hasCloudinaryConfig
    ? new CloudinaryStorage({
        cloudinary: cloudinary,
        params: {
            folder: 'wanderlust_DEV',
            allowedFormats: ["png", "jpg", "jpeg"],
        },
    })
    : multer.diskStorage({
        destination: "public/uploads",
        filename: (req, file, cb) => {
            const ext = path.extname(file.originalname);
            const basename = path.basename(file.originalname, ext).replace(/\s+/g, "-");
            cb(null, `${Date.now()}-${basename}${ext}`);
        },
    });

module.exports = {
    cloudinary,
    storage,
    hasCloudinaryConfig,
};
