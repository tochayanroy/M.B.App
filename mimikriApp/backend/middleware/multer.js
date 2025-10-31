// config/multerConfig.js
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// আপলোড ডিরেক্টরি তৈরি করুন যদি না থাকে
const uploadDir = 'uploads/';
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// স্টোরেজ কনফিগারেশন
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        let folder = 'uploads/';
        
        // ফাইল টাইপ অনুযায়ী ফোল্ডার সেট করুন
        if (file.mimetype.startsWith('image/')) {
            folder += 'images/';
        } else if (file.mimetype.startsWith('video/')) {
            folder += 'videos/';
        } else if (file.mimetype.startsWith('audio/')) {
            folder += 'audios/';
        } else {
            folder += 'others/';
        }

        // ফোল্ডার তৈরি করুন যদি না থাকে
        if (!fs.existsSync(folder)) {
            fs.mkdirSync(folder, { recursive: true });
        }

        cb(null, folder);
    },
    filename: (req, file, cb) => {
        // ইউনিক ফাইলনেম তৈরি করুন
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const fileExtension = path.extname(file.originalname);
        cb(null, file.fieldname + '-' + uniqueSuffix + fileExtension);
    }
});

// ফাইল ফিল্টার
const fileFilter = (req, file, cb) => {
    // শুধুমাত্র নির্দিষ্ট ফাইল টাইপ Allow করুন
    if (
        file.mimetype.startsWith('image/') ||
        file.mimetype.startsWith('video/') ||
        file.mimetype.startsWith('audio/')
    ) {
        cb(null, true);
    } else {
        cb(new Error('অননুমোদিত ফাইল ফরম্যাট! শুধুমাত্র ইমেজ, ভিডিও এবং অডিও ফাইল Allow করা আছে।'), false);
    }
};

// Multer instance তৈরি করুন
const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 50 * 1024 * 1024, // 50MB ম্যাক্সিমাম
    }
});

module.exports = upload;