# CV Dataset Quality Inspector

A React-based tool for detecting quality issues in computer vision annotation datasets — built for AV/CV ML pipelines.

## Features
- **Visual BBox Preview** — renders bounding boxes per image with class color coding
- **Issue Detection** — auto-detects: out-of-bounds boxes, low-confidence annotations, truncated bboxes, overlapping labels, duplicate annotations, missing labels
- **Dataset Health Score** — overall quality metric at a glance
- **Class Distribution** — bar chart showing class imbalance across dataset
- **Issue Breakdown** — click any issue type to filter images by that issue
- **Filter Views** — All / Issues Only / Clean Only
- **Detail Panel** — click any image for full annotation list with confidence scores
- **JSON Export** — exports full quality report as `dataset_quality_report.json`

## Stack
React · TypeScript · CSS

## Run Locally
```bash
npm install
npm start
```

## Relevance to AI/ML Pipelines
Directly addresses data quality challenges in AV/CV training pipelines — label noise detection, class imbalance visualization, and bounding box validation are core to any production annotation workflow.
