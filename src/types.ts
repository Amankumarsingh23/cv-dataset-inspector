export interface BoundingBox {
  x: number; y: number; width: number; height: number;
}
export interface Annotation {
  id: string;
  label: string;
  bbox: BoundingBox;
  confidence: number;
}
export interface ImageSample {
  id: string;
  filename: string;
  width: number;
  height: number;
  annotations: Annotation[];
  issues: string[];
}
export interface DatasetStats {
  totalImages: number;
  totalAnnotations: number;
  classDistribution: Record<string, number>;
  issueBreakdown: Record<string, number>;
  avgAnnotationsPerImage: number;
  imagesWithIssues: number;
}
