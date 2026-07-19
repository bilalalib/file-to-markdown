import os
import tempfile
import re
from datetime import datetime
from typing import List
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from markitdown import MarkItDown

app = FastAPI(title="Universal File-to-Markdown API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173", 
        "http://localhost:5174",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5174"
    ], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

ALLOWED_EXTENSIONS = {".pdf", ".pptx", ".docx", ".xlsx", ".csv", ".json", ".html"}

def build_toc(md_text: str) -> str:
    lines = md_text.split('\n')
    toc_lines = ["## Table of Contents"]
    has_headers = False
    
    for line in lines:
        match = re.match(r'^(#{2,6})\s+(.*)', line)
        if match:
            level = len(match.group(1))
            title = match.group(2).strip()
            slug = re.sub(r'[^a-z0-9\-]', '', title.lower().replace(' ', '-'))
            indent = "  " * (level - 2)
            toc_lines.append(f"{indent}* [{title}](#{slug})")
            has_headers = True
            
    if not has_headers:
        return md_text
        
    return "\n".join(toc_lines) + "\n\n---\n\n" + md_text

def add_frontmatter(md_text: str, filename: str, ext: str) -> str:
    word_count = len(md_text.split())
    date_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    frontmatter = f"""---
original_file: "{filename}"
source_type: "{ext}"
converted_on: "{date_str}"
word_count: {word_count}
---

"""
    return frontmatter + md_text

@app.post("/api/convert")
async def convert_files(
    files: List[UploadFile] = File(...),
    include_frontmatter: bool = Form(False),
    generate_toc: bool = Form(False)
):
    results = []
    md_parser = MarkItDown()

    for file in files:
        ext = os.path.splitext(file.filename)[1].lower()
        if ext not in ALLOWED_EXTENSIONS:
            results.append({"filename": file.filename, "error": f"Unsupported file type: {ext}"})
            continue

        temp_file_path = ""
        try:
            with tempfile.NamedTemporaryFile(delete=False, suffix=ext) as temp_file:
                content = await file.read()
                temp_file.write(content)
                temp_file_path = temp_file.name

            parsed = md_parser.convert(temp_file_path)
            final_md = parsed.text_content

            if generate_toc:
                final_md = build_toc(final_md)
            if include_frontmatter:
                final_md = add_frontmatter(final_md, file.filename, ext)

            results.append({"filename": file.filename, "markdown": final_md})

        except Exception as e:
            results.append({"filename": file.filename, "error": f"Conversion failed: {str(e)}"})
        finally:
            if os.path.exists(temp_file_path):
                os.remove(temp_file_path)

    return {"results": results}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)