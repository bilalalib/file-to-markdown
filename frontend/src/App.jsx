import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import ReactMarkdown from 'react-markdown';
import { UploadCloud, FileText, Copy, Download, RefreshCw, AlertCircle } from 'lucide-react';

export default function App() {
  const [markdown, setMarkdown] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const onDrop = useCallback(async (acceptedFiles) => {
    const file = acceptedFiles[0];
    if (!file) return;

    setIsLoading(true);
    setError(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('http://localhost:8000/api/convert', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || 'Failed to convert file');
      }

      setMarkdown(data.markdown);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'application/vnd.openxmlformats-officedocument.presentationml.presentation': ['.pptx'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'text/html': ['.html'],
      'text/csv': ['.csv']
    }
  });

  const copyToClipboard = () => {
    navigator.clipboard.writeText(markdown);
  };

  const downloadMarkdown = () => {
    const blob = new Blob([markdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'converted-document.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-gray-100 font-sans p-6 selection:bg-blue-500/30">
      {/* Header */}
      <header className="max-w-6xl mx-auto mb-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-lg">
            <FileText size={24} className="text-white" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-white">
            MarkItDown <span className="text-gray-500 font-normal">Web</span>
          </h1>
        </div>
        {markdown && (
          <button 
            onClick={() => setMarkdown('')}
            className="text-sm text-gray-400 hover:text-white flex items-center gap-2 transition-colors"
          >
            <RefreshCw size={16} /> Start Over
          </button>
        )}
      </header>

      <main className="max-w-6xl mx-auto h-[calc(100vh-120px)] flex flex-col">
        {error && (
          <div className="mb-6 p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 flex items-center gap-3">
            <AlertCircle size={20} />
            <p className="text-sm font-medium">{error}</p>
          </div>
        )}

        {/* Upload State */}
        {!markdown && (
          <div 
            {...getRootProps()} 
            className={`flex-1 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed transition-all cursor-pointer ${
              isDragActive ? 'border-blue-500 bg-blue-500/5' : 'border-gray-800 bg-[#111] hover:border-gray-700 hover:bg-[#151515]'
            }`}
          >
            <input {...getInputProps()} />
            
            {isLoading ? (
              <div className="flex flex-col items-center gap-4">
                <RefreshCw size={40} className="text-blue-500 animate-spin" />
                <p className="text-gray-400 font-medium animate-pulse">Extracting Markdown...</p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-4 text-center px-6">
                <div className="p-4 bg-gray-900 rounded-full">
                  <UploadCloud size={48} className="text-gray-400" />
                </div>
                <div>
                  <h3 className="text-lg font-medium text-gray-200 mb-1">
                    Drag & drop a document here
                  </h3>
                  <p className="text-sm text-gray-500 max-w-sm">
                    Supports .pdf, .docx, .pptx, .xlsx, .csv, and .html files.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Results State (Split Screen) */}
        {markdown && (
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-6 min-h-0">
            {/* Raw Markdown Left */}
            <div className="flex flex-col rounded-xl border border-gray-800 bg-[#111] overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800 bg-[#0a0a0a]">
                <span className="text-xs font-mono text-gray-400 uppercase tracking-wider">Raw Output</span>
                <div className="flex gap-2">
                  <button onClick={copyToClipboard} className="p-1.5 text-gray-500 hover:text-white transition-colors bg-gray-900 hover:bg-gray-800 rounded-md">
                    <Copy size={16} />
                  </button>
                  <button onClick={downloadMarkdown} className="p-1.5 text-gray-500 hover:text-white transition-colors bg-gray-900 hover:bg-gray-800 rounded-md">
                    <Download size={16} />
                  </button>
                </div>
              </div>
              <textarea 
                value={markdown}
                readOnly
                className="flex-1 w-full p-4 bg-transparent text-gray-300 font-mono text-sm resize-none focus:outline-none"
              />
            </div>

            {/* Visual Preview Right */}
            <div className="flex flex-col rounded-xl border border-gray-800 bg-[#111] overflow-hidden">
              <div className="flex items-center px-4 py-3 border-b border-gray-800 bg-[#0a0a0a]">
                <span className="text-xs font-mono text-gray-400 uppercase tracking-wider">Preview</span>
              </div>
              <div className="flex-1 overflow-y-auto p-6">
                <article className="prose prose-invert prose-sm max-w-none">
                  <ReactMarkdown>{markdown}</ReactMarkdown>
                </article>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}