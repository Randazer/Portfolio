// ─── Camera keyframes ─────────────────────────────────────
// Each key names the section it belongs to; main.js turns the section's
// scroll position into a progress value for the key.
// side: which side the text card sits on (-1 left, 1 right); the view is
// shifted so the 3D subject sits in the open half of the screen.
export const CAMERA_KEYS = [
  { id: 'hero', side: 0, pos: [0, 13, 46], target: [0, 4.5, 0] },
  { id: 'about', side: -1, pos: [24, 12, 12], target: [0, 5, 0] },
  { id: 'skills', side: 1, pos: [6, 13, -18], target: [0, 9, -46] },
  { id: 'fed-a', side: -1, pos: [-54, 12, -62], target: [-38, 7, -95] },
  { id: 'fed-b', side: 1, pos: [-8, 17, -57], target: [2, 9, -95] },
  { id: 'fed-c', side: -1, pos: [38, 15, -62], target: [46, 7, -95] },
  { id: 'proj-0', side: 1, pos: [5, 8, -114], target: [-10, 5, -128] },
  { id: 'proj-1', side: -1, pos: [-5, 9, -129], target: [10, 6, -143] },
  { id: 'proj-2', side: 1, pos: [5, 8, -144], target: [-10, 5, -158] },
  { id: 'proj-3', side: -1, pos: [-5, 9, -159], target: [10, 6, -173] },
  { id: 'exp-a', side: -1, pos: [-40, 11, -190], target: [-22, 4, -212] },
  { id: 'exp-b', side: 1, pos: [34, 15, -190], target: [24, 7, -212] },
  { id: 'contact', side: 0, pos: [10, 92, -20], target: [0, 0, -118] },
];
