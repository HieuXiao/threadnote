/**
 * Offline inline SVG visual for the sample MRI Imaging card so the workspace renders
 * crisply in local/offline desktop mode with zero external network dependencies.
 */
const MRI_SCAN_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 210" width="360" height="210">
  <defs>
    <radialGradient id="bgGlow" cx="50%" cy="50%" r="55%">
      <stop offset="0%" stop-color="#1E293B"/>
      <stop offset="100%" stop-color="#0B0F17"/>
    </radialGradient>
    <radialGradient id="brainMass" cx="48%" cy="48%" r="52%">
      <stop offset="0%" stop-color="#64748B" stop-opacity="0.72"/>
      <stop offset="68%" stop-color="#334155" stop-opacity="0.88"/>
      <stop offset="100%" stop-color="#1E293B" stop-opacity="0.95"/>
    </radialGradient>
    <radialGradient id="roiGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#F87171" stop-opacity="0.9"/>
      <stop offset="65%" stop-color="#DC2626" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="#DC2626" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="360" height="210" fill="url(#bgGlow)"/>
  <g stroke="#334155" stroke-width="0.6" opacity="0.45">
    <line x1="0" y1="35" x2="360" y2="35"/>
    <line x1="0" y1="70" x2="360" y2="70"/>
    <line x1="0" y1="105" x2="360" y2="105"/>
    <line x1="0" y1="140" x2="360" y2="140"/>
    <line x1="0" y1="175" x2="360" y2="175"/>
    <line x1="60" y1="0" x2="60" y2="210"/>
    <line x1="120" y1="0" x2="120" y2="210"/>
    <line x1="180" y1="0" x2="180" y2="210"/>
    <line x1="240" y1="0" x2="240" y2="210"/>
    <line x1="300" y1="0" x2="300" y2="210"/>
  </g>
  <!-- Axial brain silhouette -->
  <ellipse cx="180" cy="106" rx="74" ry="84" fill="#0F172A" stroke="#94A3B8" stroke-width="2" opacity="0.85"/>
  <ellipse cx="180" cy="106" rx="64" ry="74" fill="url(#brainMass)" stroke="#CBD5E1" stroke-width="1.2" opacity="0.9"/>
  <!-- Midline & ventricles -->
  <line x1="180" y1="34" x2="180" y2="178" stroke="#0F172A" stroke-width="2.2"/>
  <path d="M174 82 C164 88 164 114 174 126 C177 116 177 92 174 82 Z" fill="#0B0F17" stroke="#64748B" stroke-width="0.8"/>
  <path d="M186 82 C196 88 196 114 186 126 C183 116 183 92 186 82 Z" fill="#0B0F17" stroke="#64748B" stroke-width="0.8"/>
  <!-- Cortical gyri hints -->
  <path d="M132 76 C144 64 156 64 166 74" fill="none" stroke="#94A3B8" stroke-width="1.3" opacity="0.5"/>
  <path d="M126 112 C138 106 150 112 158 122" fill="none" stroke="#94A3B8" stroke-width="1.3" opacity="0.5"/>
  <path d="M194 134 C208 128 220 132 230 142" fill="none" stroke="#94A3B8" stroke-width="1.3" opacity="0.5"/>
  <!-- Highlighted tumor ROI segmentation -->
  <circle cx="212" cy="84" r="24" fill="url(#roiGlow)"/>
  <path d="M201 74 C210 66 225 70 227 83 C228 96 214 102 203 95 C195 90 194 79 201 74 Z" fill="none" stroke="#FCA5A5" stroke-width="1.8" stroke-dasharray="4 2"/>
  <!-- Callout line -->
  <line x1="228" y1="76" x2="278" y2="48" stroke="#F87171" stroke-width="1.2"/>
  <circle cx="278" cy="48" r="2.5" fill="#F87171"/>
  <text x="284" y="45" fill="#FECACA" font-family="monospace" font-size="9.5" font-weight="600">ROI-01</text>
  <text x="284" y="57" fill="#94A3B8" font-family="monospace" font-size="8">T1c + FLAIR</text>
  <!-- Scanner HUD labels -->
  <text x="14" y="22" fill="#94A3B8" font-family="monospace" font-size="9">AXIAL T1w-CE // 3.0T</text>
  <text x="14" y="196" fill="#64748B" font-family="monospace" font-size="8.5">SLICE 074/155  FOV 240mm</text>
  <text x="266" y="196" fill="#94A3B8" font-family="monospace" font-size="8.5">VOXEL 1.0³ mm</text>
</svg>
`.trim();

export const SAMPLE_MRI_IMAGE_DATA_URI = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(MRI_SCAN_SVG)}`;
