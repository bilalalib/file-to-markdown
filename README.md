# AnyDoc.md

**Live Application:** [anythingtomarkdown.vercel.app](https://anythingtomarkdown.vercel.app)

## Overview

AnyDoc.md is a full-stack web application engineered to extract clean, structured Markdown from complex and proprietary document formats. Built primarily for developers, data engineers, and researchers, the application serves as a robust ingestion tool for formatting raw data prior to its integration into Large Language Models (LLMs), Retrieval-Augmented Generation (RAG) pipelines, and static documentation generators.

The system bypasses the need for custom parsing scripts by providing a streamlined, batch-capable graphical interface that operates entirely in the browser while leveraging a high-performance Python backend.

## Key Features

*   **Universal Format Support:** Natively parses PDF, Microsoft Office Suite (DOCX, PPTX, XLSX), HTML, and CSV files.
*   **Batch Processing Engine:** Supports asynchronous bulk file conversion with native client-side `.zip` packaging.
*   **Split-Pane Validation:** Features a dual-pane interface offering immediate, side-by-side validation of the raw Markdown syntax against its rendered visual equivalent.
*   **Algorithmic Table of Contents:** Dynamically scans output headers to generate and inject a linked Table of Contents for extensive documents.
*   **YAML Frontmatter Injection:** Appends critical file metadata (source type, conversion timestamp, word count) for seamless integration into static site generators and knowledge vaults.
*   **Native File System Routing:** Utilizes modern browser APIs to automatically inherit and preserve original filenames during the download sequence.
*   **Zero-Persistence Architecture:** The backend utilizes transient memory streams and temporary files that are strictly purged upon conversion, ensuring maximum data privacy.

## Technical Architecture

### Frontend:
*   React.js (scaffolded via Vite)
*   Tailwind CSS (customized dark theme with @tailwindcss/typography integration)
*   JSZip & FileSaver (client-side archive generation)
*   Deployed via Vercel

### Backend:
*   Python / FastAPI
*   markitdown (Core parsing engine developed by Microsoft)
*   python-multipart (Stream-based file handling)
*   Deployed via Render

## Local Development Setup

### Prerequisites
*   Node.js
*   Python 3.9+

### Github Configuration
```bash
git clone https://github.com/YOUR_GITHUB_USERNAME/file-to-markdown.git
cd file-to-markdown
```

### Backend Configuration
Open a terminal and navigate to the backend directory:

```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```

### Frontend Configuration
Open a second terminal instance and navigate to the frontend directory:

```bash
cd frontend
npm install
npm run dev
```

The Vite development server will initialize on http://localhost:5173.

## Usage

* Access the interface via the local or production URL.
* Drag and drop single or multiple supported files into the upload zone.
* Toggle the "Parsers" settings (YAML Frontmatter / Inject ToC) as required by your pipeline.
* Review the raw output and visual rendering.
* Extract the data using the clipboard function, individual download, or the "ZIP All" batch utility.

## License

Distributed under the MIT License. See `LICENSE` for more information.
