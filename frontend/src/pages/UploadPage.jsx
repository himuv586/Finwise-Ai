import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../utils/api';

const SAMPLE_CSV = `date,amount,type,description
2024-01-15,2500.00,income,Monthly Salary Deposit
2024-01-16,85.50,expense,Netflix Subscription
2024-01-17,234.10,expense,Grocery run at Walmart
2024-01-18,45.00,expense,Uber ride to airport
2024-01-19,120.00,expense,Dinner at Italian restaurant
2024-01-20,1200.00,expense,Monthly rent payment
2024-01-21,50.00,expense,Spotify and Apple music
2024-01-22,300.00,expense,Shopping at Amazon`;

export default function UploadPage() {
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const fileRef = useRef(null);

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped && dropped.name.endsWith('.csv')) {
      setFile(dropped);
      setError('');
    } else {
      setError('Please drop a valid CSV file.');
    }
  };

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (selected) {
      setFile(selected);
      setError('');
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    setError('');
    setResult(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await api.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setResult(res.data);
      setFile(null);
      if (fileRef.current) fileRef.current.value = '';
    } catch (err) {
      setError(err.response?.data?.error || 'Upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const downloadSample = () => {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sample_transactions.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <h1 className="font-display text-3xl font-bold text-fw-text">Import Bank Statement</h1>
        <p className="text-fw-text-subtle mt-1">Upload a CSV file to automatically import and categorize your transactions</p>
      </div>

      {/* CSV Format Guide */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-base font-semibold text-fw-text">Expected CSV Format</h2>
          <button onClick={downloadSample} className="btn-ghost text-sm py-2 px-4">↓ Sample CSV</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs font-mono">
            <thead>
              <tr className="border-b border-white/10 text-fw-green">
                <th className="text-left pb-2 pr-4">date</th>
                <th className="text-left pb-2 pr-4">amount</th>
                <th className="text-left pb-2 pr-4">type</th>
                <th className="text-left pb-2">description</th>
              </tr>
            </thead>
            <tbody className="text-fw-text-subtle divide-y divide-white/5">
              <tr>
                <td className="py-1.5 pr-4">2024-01-15</td>
                <td className="py-1.5 pr-4">2500.00</td>
                <td className="py-1.5 pr-4">income</td>
                <td className="py-1.5">Monthly Salary</td>
              </tr>
              <tr>
                <td className="py-1.5 pr-4">2024-01-16</td>
                <td className="py-1.5 pr-4">85.50</td>
                <td className="py-1.5 pr-4">expense</td>
                <td className="py-1.5">Netflix Subscription</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="text-fw-text-subtle text-xs mt-3">
          Column names are flexible — we also detect: Amount, AMOUNT, Description, DESCRIPTION, Date, etc.
          Categories are auto-detected from descriptions using AI.
        </p>
      </div>

      {/* Drop Zone */}
      <div
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className="relative cursor-pointer"
        onClick={() => !file && fileRef.current?.click()}
      >
        <motion.div
          animate={{
            borderColor: dragging ? 'rgba(125,255,155,0.6)' : file ? 'rgba(125,255,155,0.4)' : 'rgba(255,255,255,0.1)',
            background: dragging ? 'rgba(125,255,155,0.08)' : file ? 'rgba(125,255,155,0.04)' : 'rgba(255,255,255,0.02)',
          }}
          className="border-2 border-dashed rounded-2xl p-12 text-center transition-all"
        >
          <input ref={fileRef} type="file" accept=".csv" className="hidden" onChange={handleFileChange} />

          {file ? (
            <div className="space-y-3">
              <div className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center"
                style={{ background: 'rgba(125,255,155,0.15)', border: '1px solid rgba(125,255,155,0.3)' }}>
                <span className="text-fw-green text-2xl">✓</span>
              </div>
              <p className="font-display font-semibold text-fw-text">{file.name}</p>
              <p className="text-fw-text-subtle text-sm font-mono">{(file.size / 1024).toFixed(1)} KB</p>
              <button
                onClick={(e) => { e.stopPropagation(); setFile(null); }}
                className="text-xs text-fw-text-subtle hover:text-red-400 transition-colors underline"
              >
                Remove file
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center"
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}>
                <span className="text-fw-text-subtle text-2xl">⇑</span>
              </div>
              <div>
                <p className="font-display font-semibold text-fw-text">
                  {dragging ? 'Drop it here!' : 'Drag & drop your CSV file'}
                </p>
                <p className="text-fw-text-subtle text-sm mt-1">or click to browse • Max 5MB</p>
              </div>
            </div>
          )}
        </motion.div>
      </div>

      {/* Error */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="px-4 py-3 rounded-xl text-sm text-red-400"
            style={{ background: 'rgba(255,107,107,0.1)', border: '1px solid rgba(255,107,107,0.2)' }}
          >
            {error}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Upload button */}
      {file && (
        <button
          onClick={handleUpload}
          disabled={uploading}
          className="btn-primary w-full flex items-center justify-center gap-3 py-3.5"
        >
          {uploading ? (
            <>
              <div className="w-5 h-5 border-2 border-fw-bg-dark/40 border-t-fw-bg-dark rounded-full animate-spin" />
              Processing transactions…
            </>
          ) : (
            <>⇑ Import Transactions</>
          )}
        </button>
      )}

      {/* Result */}
      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass-card p-6"
            style={{ borderColor: 'rgba(125,255,155,0.25)' }}
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{ background: 'rgba(125,255,155,0.15)' }}>
                <span className="text-fw-green text-lg">✓</span>
              </div>
              <div>
                <p className="font-display font-bold text-fw-text">Import Complete!</p>
                <p className="text-fw-text-subtle text-sm">{result.message}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl text-center" style={{ background: 'rgba(125,255,155,0.08)' }}>
                <p className="font-display text-2xl font-bold text-fw-green">{result.imported}</p>
                <p className="text-fw-text-subtle text-xs mt-0.5">Imported</p>
              </div>
              <div className="p-3 rounded-xl text-center" style={{ background: 'rgba(255,107,107,0.08)' }}>
                <p className="font-display text-2xl font-bold text-red-400">{result.failed || 0}</p>
                <p className="text-fw-text-subtle text-xs mt-0.5">Failed</p>
              </div>
            </div>

            {result.errors?.length > 0 && (
              <div className="mt-4">
                <p className="text-fw-text-subtle text-xs font-mono mb-2">Errors:</p>
                {result.errors.map((e, i) => (
                  <p key={i} className="text-xs text-red-400 font-mono">{e}</p>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
