import { ImageSample, DatasetStats } from './types';

const CLASSES = ['car', 'pedestrian', 'cyclist', 'truck', 'motorcycle', 'bus', 'traffic_sign', 'cone'];
const ISSUE_TYPES = ['truncated_bbox', 'overlapping_labels', 'out_of_bounds', 'low_confidence', 'duplicate_annotation', 'missing_label'];

function randomBBox(imgW: number, imgH: number) {
  const x = Math.random() * imgW * 0.8;
  const y = Math.random() * imgH * 0.8;
  const w = 20 + Math.random() * imgW * 0.3;
  const h = 20 + Math.random() * imgH * 0.3;
  return { x: Math.round(x), y: Math.round(y), width: Math.round(w), height: Math.round(h) };
}

function detectIssues(annotations: any[], imgW: number, imgH: number): string[] {
  const issues: string[] = [];
  annotations.forEach(ann => {
    if (ann.bbox.x + ann.bbox.width > imgW || ann.bbox.y + ann.bbox.height > imgH) issues.push('out_of_bounds');
    if (ann.confidence < 0.4) issues.push('low_confidence');
    if (ann.bbox.width < 15 || ann.bbox.height < 15) issues.push('truncated_bbox');
  });
  // check overlaps
  for (let i = 0; i < annotations.length; i++) {
    for (let j = i + 1; j < annotations.length; j++) {
      const a = annotations[i].bbox, b = annotations[j].bbox;
      if (a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y) {
        if (annotations[i].label === annotations[j].label) issues.push('duplicate_annotation');
        else issues.push('overlapping_labels');
      }
    }
  }
  if (Math.random() < 0.1) issues.push('missing_label');
  return [...new Set(issues)];
}

export function generateDataset(count: number = 40): ImageSample[] {
  return Array.from({ length: count }, (_, i) => {
    const w = 640 + Math.floor(Math.random() * 640);
    const h = 480 + Math.floor(Math.random() * 320);
    const numAnns = Math.floor(Math.random() * 8) + 1;
    const annotations = Array.from({ length: numAnns }, (_, j) => ({
      id: `ann_${i}_${j}`,
      label: CLASSES[Math.floor(Math.random() * CLASSES.length)],
      bbox: randomBBox(w, h),
      confidence: Math.round((0.2 + Math.random() * 0.8) * 100) / 100,
    }));
    const issues = detectIssues(annotations, w, h);
    return { id: `img_${i}`, filename: `frame_${String(i).padStart(4, '0')}.jpg`, width: w, height: h, annotations, issues };
  });
}

export function computeStats(samples: ImageSample[]): DatasetStats {
  const classDistribution: Record<string, number> = {};
  const issueBreakdown: Record<string, number> = {};
  let totalAnnotations = 0;
  samples.forEach(s => {
    s.annotations.forEach(a => {
      classDistribution[a.label] = (classDistribution[a.label] || 0) + 1;
      totalAnnotations++;
    });
    s.issues.forEach(issue => { issueBreakdown[issue] = (issueBreakdown[issue] || 0) + 1; });
  });
  return {
    totalImages: samples.length,
    totalAnnotations,
    classDistribution,
    issueBreakdown,
    avgAnnotationsPerImage: Math.round((totalAnnotations / samples.length) * 10) / 10,
    imagesWithIssues: samples.filter(s => s.issues.length > 0).length,
  };
}
