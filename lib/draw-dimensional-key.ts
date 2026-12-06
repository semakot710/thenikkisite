import { KEY_CONTOURS, KEY_HEIGHT, KEY_PATH, KEY_WIDTH, KEY_WINDING } from './key-geometry';

const DEPTH = 16;
const HALF_DEPTH = DEPTH / 2;
const CENTER_X = KEY_WIDTH / 2;
const PADDING = 3;
let face: Path2D | undefined;

// Build the walls around every contour, including the openings in the original logo.
const walls = KEY_CONTOURS.flatMap(contour => contour.map((a, index) => {
  const b = contour[(index + 1) % contour.length];
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const length = Math.hypot(dx, dy) || 1;
  return { a, b, nx: KEY_WINDING * dy / length, ny: -KEY_WINDING * dx / length };
}));

/** Orthographic projection of the exact SVG face and a solid, shaded extrusion. */
export function drawDimensionalKey(context: CanvasRenderingContext2D, angle: number, width: number, height: number, ratio: number) {
  face ??= new Path2D(KEY_PATH);
  const scale = Math.min((width - PADDING * 2) / KEY_WIDTH, (height - PADDING * 2) / KEY_HEIGHT);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const projectX = (x: number, z: number) => CENTER_X + (x - CENTER_X) * cos + z * sin;

  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, width, height);
  if (scale <= 0) return;
  context.translate(width / 2 - CENTER_X * scale, (height - KEY_HEIGHT * scale) / 2);
  context.scale(scale, scale);

  const drawFace = (z: number, near: boolean) => {
    if (Math.abs(cos) < 0.0001) return;
    context.save();
    context.transform(cos, 0, 0, 1, CENTER_X * (1 - cos) + z * sin, 0);
    const sheen = Math.round(12 * Math.abs(sin));
    const gradient = context.createLinearGradient(0, 0, KEY_WIDTH, KEY_HEIGHT);
    gradient.addColorStop(0, `rgb(${35 + sheen}, ${36 + sheen}, ${36 + sheen})`);
    gradient.addColorStop(0.4, '#080909');
    gradient.addColorStop(0.65, `rgb(${20 + sheen}, ${21 + sheen}, ${21 + sheen})`);
    gradient.addColorStop(1, '#050606');
    context.fillStyle = near ? gradient : '#151717';
    context.fill(face!);
    if (near) {
      // A fine bevel catches the light without changing the silhouette.
      context.clip(face!);
      const edge = context.createLinearGradient(0, 0, KEY_WIDTH, KEY_HEIGHT);
      edge.addColorStop(0, 'rgba(205, 210, 210, .65)');
      edge.addColorStop(0.4, 'rgba(115, 120, 120, .3)');
      edge.addColorStop(1, 'rgba(70, 75, 75, .12)');
      context.strokeStyle = edge;
      context.lineWidth = 1.5;
      context.lineJoin = 'round';
      context.stroke(face!);
    }
    context.restore();
  };

  const nearZ = cos >= 0 ? HALF_DEPTH : -HALF_DEPTH;
  drawFace(-nearZ, false);

  const visibleWalls = walls.filter(wall => -wall.nx * sin > 0.00001)
    .sort((a, b) => -(a.a[0] + a.b[0] - b.a[0] - b.b[0]) * sin);

  for (const wall of visibleWalls) {
    const nx = wall.nx * cos;
    const nz = -wall.nx * sin;
    const light = Math.max(0, nx * -0.55 + wall.ny * -0.35 + nz * 0.76);
    const highlight = Math.pow(Math.max(0, nx * -0.3 + wall.ny * -0.2 + nz * 0.93), 18);
    const shade = Math.round(30 + light * 75 + highlight * 36);
    context.beginPath();
    context.moveTo(projectX(wall.a[0], -HALF_DEPTH), wall.a[1]);
    context.lineTo(projectX(wall.b[0], -HALF_DEPTH), wall.b[1]);
    context.lineTo(projectX(wall.b[0], HALF_DEPTH), wall.b[1]);
    context.lineTo(projectX(wall.a[0], HALF_DEPTH), wall.a[1]);
    context.closePath();
    context.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 2})`;
    context.fill();
    // Close subpixel seams between the adjacent curved wall segments.
    context.lineWidth = 0.4;
    context.strokeStyle = context.fillStyle;
    context.stroke();
  }
  drawFace(nearZ, true);
}
