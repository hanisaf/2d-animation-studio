// Canvas artwork for the two sets of carved chess pieces, in a 64px coordinate space.
const pieceShapes = {
  p: ['M26 32 C16 22 24 13 32 13 C40 13 48 22 38 32 C38 40 42 44 45 48 H19 C22 44 26 40 26 32 Z', 'M25 33 Q32 36 39 33'],
  n: ['M18 47 C22 39 38 39 37 27 L29 32 L18 34 L13 28 L22 18 L24 11 L30 15 L35 9 L39 16 C51 23 51 36 47 48 Z', 'M36 18 Q46 27 43 41 M24 23 L26 22'],
  b: ['M22 46 Q29 40 27 35 C17 31 20 23 25 18 L32 10 L39 18 C44 23 47 31 37 35 Q35 40 42 46 Z', 'M34 19 L30 27 M26 35 Q32 37 38 35'],
  r: ['M18 12 H24 V19 H29 V12 H35 V19 H40 V12 H46 V24 L41 30 L42 42 L46 48 H18 L22 42 L23 30 L18 24 Z', 'M20 25 H44 M22 42 H42'],
  q: ['M20 46 L16 22 L25 31 L26 15 L32 28 L39 15 L40 31 L48 22 L44 46 Z', 'M19 37 Q32 42 45 37'],
  k: ['M24 46 Q24 39 17 34 C10 27 19 20 25 24 L30 31 L32 17 L34 31 L39 24 C45 20 54 27 47 34 Q40 39 40 46 Z', 'M24 39 Q32 36 40 39'],
};

const marks = {
  b: [[32, 10, 2.6]],
  q: [[15, 21, 2.8], [26, 14, 3], [39, 14, 3], [49, 21, 2.8]],
};

const pedestal = 'M20 45 H44 L48 50 V54 H50 Q53 54 53 58 H11 Q11 54 14 54 H16 V50 Z';

function renderPiece(color, type) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  context.scale(2, 2);
  context.lineJoin = 'round';
  context.lineCap = 'round';

  context.fillStyle = '#28182b4d';
  context.beginPath();
  context.ellipse(32, 58, 24, 3.8, 0, 0, Math.PI * 2);
  context.fill();

  const light = color === 'w';
  const gradient = context.createLinearGradient(14, 11, 49, 58);
  gradient.addColorStop(0, light ? '#fff6dc' : '#624e70');
  gradient.addColorStop(.55, light ? '#ffe8b9' : '#3e2b50');
  gradient.addColorStop(1, light ? '#dca66b' : '#25172f');
  const edge = light ? '#563144' : '#201529';
  const detail = light ? '#9e644e' : '#b89ac1';
  context.fillStyle = gradient;
  context.strokeStyle = edge;
  context.lineWidth = 2.6;

  for (const outline of [pieceShapes[type][0], pedestal]) {
    const path = new Path2D(outline);
    context.fill(path);
    context.stroke(path);
  }
  for (const [x, y, radius] of marks[type] ?? []) {
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
    context.stroke();
  }
  if (type === 'k') {
    const cross = new Path2D('M29 7 H35 V12 H40 V17 H35 V23 H29 V17 H24 V12 H29 Z');
    context.fill(cross);
    context.stroke(cross);
  }
  context.lineWidth = 1.5;
  context.strokeStyle = detail;
  context.stroke(new Path2D(pieceShapes[type][1] + ' M20 51 H44 M16 55 H48'));
  return canvas.toDataURL();
}

export function pieceImages() {
  return Object.fromEntries(['w', 'b'].flatMap(color =>
    Object.keys(pieceShapes).map(type => [color + type, renderPiece(color, type)])
  ));
}
