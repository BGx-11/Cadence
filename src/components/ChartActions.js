"use client";

import { useEffect, useRef, useState } from 'react';
import { Copy, Check, Download } from 'lucide-react';
import { formatPracticeChartText } from '@/lib/musicTheory';

export default function ChartActions({ title, analysisResult, chords, capoFret, chartKey }) {
  const [status, setStatus] = useState('');
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const chart = () => formatPracticeChartText({
    title,
    key: chartKey,
    bpm: analysisResult.bpm,
    timeSignature: analysisResult.timeSignature,
    sections: analysisResult.sections,
    capoFret,
    chords,
  });

  const copy = async () => {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(chart());
      setStatus('Copied');
    } catch {
      setStatus('Copy unavailable. Use Download to save the chart.');
    }
    timer.current = setTimeout(() => setStatus(''), 3500);
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([chart()], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = title.replace(/\.[^/.]+$/, '') + '-chords.txt';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="chart-actions">
      <button className="btn btn-secondary" onClick={copy} aria-live="polite">
        {status === 'Copied' ? <Check size={15} /> : <Copy size={15} />}
        {status === 'Copied' ? 'Copied' : 'Copy'}
      </button>
      <button className="btn btn-secondary" onClick={download} title="Download chord chart (.txt)">
        <Download size={15} /> Download
      </button>
      {status && status !== 'Copied' && <span role="status">{status}</span>}
    </div>
  );
}
