# PDF Parser Server

Local development server for parsing PDF files (required because pdfjs-dist breaks in Expo + Hermes).

## Setup

1. Install dependencies:
```bash
npm install
```

2. Start the server:
```bash
npm run dev
```

The server will run on `http://localhost:3333`

## Usage

The server exposes a single endpoint:

**POST** `/parse-pdf`

Accepts a multipart/form-data file upload and returns extracted text.

**Request:**
- Form field: `file` (PDF file)

**Response:**
```json
{
  "text": "extracted text content",
  "pages": 5
}
```

## Notes

- For physical devices: Replace `localhost` with your computer's IP address in `src/services/pdfUploadService.ts`
- Server must be running before uploading PDFs in the app
- This is a dev-only solution; production should use a cloud function or edge endpoint

