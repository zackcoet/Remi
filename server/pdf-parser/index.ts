import express from 'express';
import multer from 'multer';
import cors from 'cors';

// pdf-parse is a CommonJS module, use require
const pdfParse = require('pdf-parse');

const app = express();

// Enable CORS for Expo app
app.use(cors());

const upload = multer();

app.post('/parse-pdf', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    console.log('📄 Parsing PDF:', req.file.originalname, 'size:', req.file.size);

    const data = await pdfParse(req.file.buffer);

    console.log('✅ PDF parsed successfully:', data.numpages, 'pages,', data.text.length, 'characters');

    res.json({
      text: data.text,
      pages: data.numpages,
    });
  } catch (err) {
    console.error('❌ PDF parse error:', err);
    res.status(500).json({ error: 'Failed to parse PDF' });
  }
});

const PORT = 3333;
app.listen(PORT, () => {
  console.log('📄 PDF parser running on http://localhost:' + PORT);
});

