import React, { useState, useMemo } from 'react';
import { generateDataset, computeStats } from './dataGenerator';
import { ImageSample, DatasetStats } from './types';
import './App.css';

const ISSUE_COLORS: Record<string, string> = {
  out_of_bounds: '#ef4444',
  low_confidence: '#f97316',
  truncated_bbox: '#eab308',
  overlapping_labels: '#8b5cf6',
  duplicate_annotation: '#ec4899',
  missing_label: '#06b6d4',
};

const CLASS_COLORS = ['#3b82f6','#10b981','#f59e0b','#ef4444','#8b5cf6','#06b6d4','#ec4899','#84cc16'];

function BBoxCanvas({ sample }: { sample: ImageSample }) {
  const scale = 300 / sample.width;
  const h = sample.height * scale;
  return (
    <div className="bbox-canvas" style={{ width: 300, height: h, position: 'relative', background: '#1e293b', borderRadius: 6, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#475569', fontSize: 12 }}>
        {sample.filename}
      </div>
      {sample.annotations.map((ann, i) => {
        const colorIdx = ['car','pedestrian','cyclist','truck','motorcycle','bus','traffic_sign','cone'].indexOf(ann.label);
        const color = CLASS_COLORS[colorIdx % CLASS_COLORS.length];
        return (
          <div key={ann.id} style={{
            position: 'absolute',
            left: ann.bbox.x * scale,
            top: ann.bbox.y * scale,
            width: ann.bbox.width * scale,
            height: ann.bbox.height * scale,
            border: `2px solid ${color}`,
            boxSizing: 'border-box',
          }}>
            <span style={{ background: color, color: '#fff', fontSize: 9, padding: '1px 3px', position: 'absolute', top: -14, left: 0, whiteSpace: 'nowrap' }}>
              {ann.label} {ann.confidence}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function StatCard({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="stat-card">
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}

function ClassBar({ label, count, max, idx }: { label: string; count: number; max: number; idx: number }) {
  return (
    <div className="class-bar-row">
      <span className="class-label">{label}</span>
      <div className="class-bar-track">
        <div className="class-bar-fill" style={{ width: `${(count / max) * 100}%`, background: CLASS_COLORS[idx % CLASS_COLORS.length] }} />
      </div>
      <span className="class-count">{count}</span>
    </div>
  );
}

export default function App() {
  const [samples] = useState<ImageSample[]>(() => generateDataset(40));
  const stats: DatasetStats = useMemo(() => computeStats(samples), [samples]);
  const [filter, setFilter] = useState<'all' | 'issues' | 'clean'>('all');
  const [selectedIssue, setSelectedIssue] = useState<string | null>(null);
  const [selected, setSelected] = useState<ImageSample | null>(null);

  const filtered = samples.filter(s => {
    if (filter === 'issues') return s.issues.length > 0;
    if (filter === 'clean') return s.issues.length === 0;
    if (selectedIssue) return s.issues.includes(selectedIssue);
    return true;
  });

  const maxClass = Math.max(...Object.values(stats.classDistribution));
  const healthScore = Math.round(((stats.totalImages - stats.imagesWithIssues) / stats.totalImages) * 100);

  const exportReport = () => {
    const report = { generated: new Date().toISOString(), stats, issues_per_image: samples.map(s => ({ id: s.id, filename: s.filename, issues: s.issues, annotation_count: s.annotations.length })) };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'dataset_quality_report.json'; a.click();
  };

  return (
    <div className="app">
      <header className="header">
        <div className="header-left">
          <div className="logo">CV Inspector</div>
          <div className="header-sub">Dataset Quality Analysis · {stats.totalImages} images</div>
        </div>
        <button className="export-btn" onClick={exportReport}>Export Report JSON</button>
      </header>

      <div className="main">
        {/* Stats Row */}
        <div className="stats-row">
          <StatCard label="Total Images" value={stats.totalImages} />
          <StatCard label="Total Annotations" value={stats.totalAnnotations} sub={`avg ${stats.avgAnnotationsPerImage}/img`} />
          <StatCard label="Images with Issues" value={stats.imagesWithIssues} sub={`${Math.round((stats.imagesWithIssues/stats.totalImages)*100)}% of dataset`} />
          <div className="stat-card health-card">
            <div className="health-ring">
              <svg viewBox="0 0 60 60" width="60" height="60">
                <circle cx="30" cy="30" r="25" fill="none" stroke="#1e293b" strokeWidth="6"/>
                <circle cx="30" cy="30" r="25" fill="none" stroke={healthScore > 70 ? '#10b981' : healthScore > 40 ? '#f59e0b' : '#ef4444'} strokeWidth="6"
                  strokeDasharray={`${(healthScore / 100) * 157} 157`} strokeLinecap="round" transform="rotate(-90 30 30)"/>
              </svg>
              <span className="health-pct">{healthScore}%</span>
            </div>
            <div className="stat-label">Health Score</div>
          </div>
        </div>

        <div className="content-row">
          {/* Left: Class Distribution + Issue Breakdown */}
          <div className="left-panel">
            <div className="panel">
              <div className="panel-title">Class Distribution</div>
              {Object.entries(stats.classDistribution).sort((a,b) => b[1]-a[1]).map(([label, count], i) => (
                <ClassBar key={label} label={label} count={count} max={maxClass} idx={i} />
              ))}
            </div>
            <div className="panel">
              <div className="panel-title">Issue Breakdown</div>
              {Object.entries(stats.issueBreakdown).sort((a,b) => b[1]-a[1]).map(([issue, count]) => (
                <div key={issue} className={`issue-chip-row ${selectedIssue === issue ? 'active' : ''}`} onClick={() => { setSelectedIssue(selectedIssue === issue ? null : issue); setFilter('all'); }}>
                  <span className="issue-dot" style={{ background: ISSUE_COLORS[issue] || '#64748b' }} />
                  <span className="issue-name">{issue.replace(/_/g, ' ')}</span>
                  <span className="issue-count">{count}</span>
                </div>
              ))}
              {Object.keys(stats.issueBreakdown).length === 0 && <div className="empty-msg">No issues detected 🎉</div>}
            </div>
          </div>

          {/* Right: Image Grid */}
          <div className="right-panel">
            <div className="filter-row">
              {(['all','issues','clean'] as const).map(f => (
                <button key={f} className={`filter-btn ${filter === f && !selectedIssue ? 'active' : ''}`} onClick={() => { setFilter(f); setSelectedIssue(null); }}>
                  {f === 'all' ? 'All' : f === 'issues' ? `⚠ Issues (${stats.imagesWithIssues})` : `✓ Clean (${stats.totalImages - stats.imagesWithIssues})`}
                </button>
              ))}
              {selectedIssue && <span className="active-filter-tag">Filtered: {selectedIssue.replace(/_/g,' ')} <button onClick={() => setSelectedIssue(null)}>×</button></span>}
            </div>
            <div className="image-grid">
              {filtered.map(s => (
                <div key={s.id} className={`image-card ${selected?.id === s.id ? 'selected' : ''}`} onClick={() => setSelected(selected?.id === s.id ? null : s)}>
                  <BBoxCanvas sample={s} />
                  <div className="image-meta">
                    <span className="image-name">{s.filename}</span>
                    <span className="image-ann-count">{s.annotations.length} ann</span>
                  </div>
                  {s.issues.length > 0 && (
                    <div className="issue-tags">
                      {s.issues.slice(0, 2).map(issue => (
                        <span key={issue} className="issue-tag" style={{ borderColor: ISSUE_COLORS[issue] || '#64748b', color: ISSUE_COLORS[issue] || '#64748b' }}>
                          {issue.replace(/_/g,' ')}
                        </span>
                      ))}
                      {s.issues.length > 2 && <span className="issue-tag-more">+{s.issues.length - 2}</span>}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Detail Panel */}
        {selected && (
          <div className="detail-panel">
            <div className="detail-header">
              <span>{selected.filename} — {selected.width}×{selected.height}px</span>
              <button onClick={() => setSelected(null)}>✕ Close</button>
            </div>
            <div className="detail-body">
              <BBoxCanvas sample={selected} />
              <div className="detail-info">
                <div className="detail-section">
                  <div className="detail-section-title">Annotations ({selected.annotations.length})</div>
                  {selected.annotations.map(ann => (
                    <div key={ann.id} className="ann-row">
                      <span className="ann-label" style={{ color: CLASS_COLORS[['car','pedestrian','cyclist','truck','motorcycle','bus','traffic_sign','cone'].indexOf(ann.label) % 8] }}>{ann.label}</span>
                      <span className="ann-bbox">[{ann.bbox.x},{ann.bbox.y},{ann.bbox.width},{ann.bbox.height}]</span>
                      <span className={`ann-conf ${ann.confidence < 0.4 ? 'low' : ann.confidence < 0.7 ? 'mid' : 'high'}`}>{ann.confidence}</span>
                    </div>
                  ))}
                </div>
                <div className="detail-section">
                  <div className="detail-section-title">Detected Issues ({selected.issues.length})</div>
                  {selected.issues.length === 0
                    ? <div className="clean-badge">✓ No issues</div>
                    : selected.issues.map(issue => (
                      <div key={issue} className="issue-detail-row">
                        <span className="issue-dot" style={{ background: ISSUE_COLORS[issue] || '#64748b' }} />
                        {issue.replace(/_/g, ' ')}
                      </div>
                    ))
                  }
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
