import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import ReactMarkdown from 'react-markdown';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { UploadCloud, FileText, Copy, Download, RefreshCw, AlertCircle, Archive, Settings, FileType } from 'lucide-react';

export default function App() {
  const [results, setResults] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [globalError, setGlobalError] = useState(null);
  
  const [options, setOptions] = useState({
    frontmatter: false,
    generateToc: false
  });

  const onDrop = useCallback(async (acceptedFiles) => {
    if (acceptedFiles.length === 0) return;

    setIsLoading(true);
    setGlobalError(null);
    setResults([]);
    setActiveIndex(0);

    const formData = new FormData();
    acceptedFiles.forEach(file => {
      formData.append('files', file);
    });
    formData.append('include_frontmatter', options.frontmatter);
    formData.append('generate_toc', options.generateToc);

    try {
      const response = await fetch('https://file-to-markdown-blk0.onrender.com/api/convert', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || 'Failed to communicate with server');
      }

      setResults(data.results);
    } catch (err) {
      setGlobalError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [options]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: true,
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
    const text = results[activeIndex]?.markdown;
    if (text) navigator.clipboard.writeText(text);
  };

  const downloadSingle = async () => {
    const file = results[activeIndex];
    if (!file || file.error) return;
    
    const defaultName = file.filename.replace(/\.[^/.]+$/, "") + ".md";

    try {
      
      if (window.showSaveFilePicker) {
        const handle = await window.showSaveFilePicker({
          suggestedName: defaultName,
          types: [{
            description: 'Markdown Document',
            accept: {'text/markdown': ['.md']},
          }],
        });
        const writable = await handle.createWritable();
        await writable.write(file.markdown);
        await writable.close();
      } else {
        
        const blob = new Blob([file.markdown], { type: 'text/markdown' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = defaultName;
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch (err) {
      
      console.log("Download cancelled", err);
    }
  };

  const downloadAllZip = async () => {
    const zip = new JSZip();
    let hasFiles = false;

    results.forEach(file => {
      if (!file.error && file.markdown) {
        const safeName = file.filename.replace(/\.[^/.]+$/, "") + ".md";
        zip.file(safeName, file.markdown);
        hasFiles = true;
      }
    });

    if (hasFiles) {
      const content = await zip.generateAsync({ type: "blob" });
      saveAs(content, "anydoc-batch.zip");
    }
  };

  const activeFile = results[activeIndex];

  return (
    <div className="min-h-screen flex flex-col text-gray-100 font-sans p-6 selection:bg-blue-500/30 relative z-0"
      style={{
        backgroundImage: "url('/bg.jpeg')",
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed'
      }}>
        <div className="absolute inset-0 bg-[#0a0a0a]/85 -z-10"></div>
      
      {/* Header & Settings */}
      <header className="max-w-6xl w-full mx-auto mb-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="bg-white p-2 rounded-lg">
            <FileType size={24} className="text-black" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            AnyDoc<span className="text-gray-500 font-medium">.md</span>
          </h1>
        </div>

        <div className="flex items-center gap-6 bg-[#111] border border-gray-800 rounded-lg px-4 py-2">
          <div className="flex items-center gap-2 text-gray-400">
            <Settings size={16} />
            <span className="text-xs font-bold uppercase tracking-wider">Parsers</span>
          </div>
          <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer hover:text-white transition-colors">
            <input 
              type="checkbox" 
              checked={options.frontmatter} 
              onChange={(e) => setOptions({...options, frontmatter: e.target.checked})}
              className="rounded bg-gray-800 border-gray-700 text-white focus:ring-white focus:ring-offset-gray-900" 
            />
            YAML Frontmatter
          </label>
          <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer hover:text-white transition-colors">
            <input 
              type="checkbox" 
              checked={options.generateToc} 
              onChange={(e) => setOptions({...options, generateToc: e.target.checked})}
              className="rounded bg-gray-800 border-gray-700 text-white focus:ring-white focus:ring-offset-gray-900" 
            />
            Inject ToC
          </label>
        </div>
      </header>

      <main className="max-w-6xl w-full mx-auto flex-1 flex flex-col min-h-0">
        {globalError && (
          <div className="mb-6 p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 flex items-center gap-3">
            <AlertCircle size={20} />
            <p className="text-sm font-medium">{globalError}</p>
          </div>
        )}

        {/* Hero & Upload State */}
        {results.length === 0 && (
          <div className="flex-1 flex flex-col items-center justify-center py-12">
            
            {/* Hero Text */}
            <div className="text-center mb-12 max-w-3xl">
              <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-white mb-6">
                Transform Documents into AI-Ready Markdown
              </h2>
              <p className="text-lg text-gray-400 leading-relaxed">
                Convert PDFs, Word docs, presentations, and spreadsheets into clean, structured Markdown — the language of LLMs, developers, and the future of documentation.
              </p>
            </div>

            {/* Dropzone */}
            <div 
              {...getRootProps()} 
              className={`w-full max-w-3xl py-16 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed transition-all cursor-pointer ${
                isDragActive ? 'border-white bg-white/5' : 'border-gray-800 bg-[#111] hover:border-gray-600 hover:bg-[#151515]'
              }`}
            >
              <input {...getInputProps()} />
              {isLoading ? (
                <div className="flex flex-col items-center gap-4">
                  <RefreshCw size={40} className="text-white animate-spin" />
                  <p className="text-gray-400 font-medium animate-pulse">Running conversion engine...</p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-4 text-center px-6">
                  <div className="p-4 bg-gray-900 rounded-xl border border-gray-800 mb-2">
                    <UploadCloud size={40} className="text-gray-300" />
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold text-gray-200 mb-2">
                      Click to upload or drag and drop
                    </h3>
                    <p className="text-sm text-gray-500 max-w-sm">
                      Batch processing enabled. Runs locally, nothing is stored.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Supported Formats Grid */}
            <div className="w-full max-w-3xl mt-16 pt-12 border-t border-gray-900">
              <h4 className="text-center text-sm font-semibold text-gray-500 uppercase tracking-widest mb-8">Supported Formats</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
                <div>
                  <h5 className="text-gray-200 font-medium mb-3">Documents</h5>
                  <ul className="space-y-2 text-sm text-gray-500 font-mono">
                    <li>PDF (.pdf)</li>
                    <li>Word (.docx)</li>
                  </ul>
                </div>
                <div>
                  <h5 className="text-gray-200 font-medium mb-3">Presentations</h5>
                  <ul className="space-y-2 text-sm text-gray-500 font-mono">
                    <li>PowerPoint (.pptx)</li>
                  </ul>
                </div>
                <div>
                  <h5 className="text-gray-200 font-medium mb-3">Spreadsheets</h5>
                  <ul className="space-y-2 text-sm text-gray-500 font-mono">
                    <li>Excel (.xlsx)</li>
                    <li>CSV (.csv)</li>
                  </ul>
                </div>
                <div>
                  <h5 className="text-gray-200 font-medium mb-3">Web</h5>
                  <ul className="space-y-2 text-sm text-gray-500 font-mono">
                    <li>HTML (.html)</li>
                  </ul>
                </div>
              </div>
            </div>

          </div>
        )}

        {/* Results State (Split Screen) */}
        {results.length > 0 && (
          <div className="flex-1 flex flex-col min-h-0 pb-8">
            {/* Batch Navigation Bar */}
            <div className="flex items-center justify-between mb-4 bg-[#111] border border-gray-800 rounded-lg p-2">
              <div className="flex gap-2 overflow-x-auto flex-1 no-scrollbar pr-4">
                {results.map((file, idx) => (
                  <button 
                    key={idx}
                    onClick={() => setActiveIndex(idx)} 
                    className={`px-4 py-2 rounded-md text-sm font-medium whitespace-nowrap transition-colors ${
                      idx === activeIndex 
                        ? 'bg-white text-black' 
                        : file.error 
                          ? 'bg-red-500/10 text-red-400 hover:bg-red-500/20' 
                          : 'bg-gray-900 text-gray-400 hover:text-gray-200 hover:bg-gray-800'
                    }`}
                  >
                    {file.filename}
                  </button>
                ))}
              </div>
              
              <div className="flex gap-2 pl-4 border-l border-gray-800 shrink-0">
                <button 
                  onClick={downloadAllZip} 
                  className="flex items-center gap-2 px-4 py-2 bg-gray-900 hover:bg-gray-800 text-gray-300 text-sm font-medium rounded-md transition-colors"
                >
                  <Archive size={16} /> ZIP All
                </button>
                <button 
                  onClick={() => setResults([])}
                  className="flex items-center gap-2 px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 text-sm font-medium rounded-md transition-colors"
                >
                  <RefreshCw size={16} /> Reset
                </button>
              </div>
            </div>

            {activeFile?.error ? (
               <div className="flex-1 flex items-center justify-center rounded-xl border border-red-500/20 bg-[#111]">
                 <div className="text-center">
                    <AlertCircle size={48} className="mx-auto text-red-500/50 mb-4" />
                    <p className="text-red-400">{activeFile.error}</p>
                 </div>
               </div>
            ) : (
              <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-6 min-h-0">
                {/* Raw Markdown Left */}
                <div className="flex flex-col rounded-xl border border-gray-800 bg-[#111] overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800 bg-[#0a0a0a]">
                    <span className="text-xs font-mono text-gray-400 uppercase tracking-wider">Raw Output</span>
                    <div className="flex gap-2">
                      <button onClick={copyToClipboard} className="p-1.5 text-gray-500 hover:text-white transition-colors bg-gray-900 hover:bg-gray-800 rounded-md">
                        <Copy size={16} />
                      </button>
                      <button onClick={downloadSingle} className="p-1.5 text-gray-500 hover:text-white transition-colors bg-gray-900 hover:bg-gray-800 rounded-md">
                        <Download size={16} />
                      </button>
                    </div>
                  </div>
                  <textarea 
                    value={activeFile?.markdown || ''}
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
                      <ReactMarkdown>{activeFile?.markdown || ''}</ReactMarkdown>
                    </article>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="max-w-6xl w-full mx-auto mt-auto pt-6 border-t border-gray-900 flex flex-col sm:flex-row items-center justify-between text-sm text-gray-500 gap-4">
        <p>© {new Date().getFullYear()} AnyDoc.md — Local-first document parsing.</p>
        <a 
          href="https://github.com/bilalalib" 
          target="_blank" 
          rel="noopener noreferrer" 
          className="flex items-center gap-2 hover:text-gray-300 transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.2c3-.3 6-1.5 6-6.5a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 5 3 6.2 6 6.5a4.8 4.8 0 0 0-1 3.2v4"></path>
          </svg>
          <span>github.com/bilalalib</span>
        </a>
      </footer>

    </div>
  );
}