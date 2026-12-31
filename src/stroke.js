/** One stroke, on a sheet of w by h. from: the point where it goes on. */
export function drawStroke(pen, { colour, size, points }, w, h, from = 0) {
  pen.lineCap = pen.lineJoin = 'round';
  pen.strokeStyle = colour;
  for (const [wide, strong] of [[1.12, 0.35], [0.94, 1]]) {
    pen.globalAlpha = strong;
    pen.lineWidth = size * w * wide;
    pen.beginPath();
    pen.moveTo(points[from][0] * w, points[from][1] * h);
    for (let i = from; i < points.length; i++) pen.lineTo(points[i][0] * w + 0.01, points[i][1] * h);
    pen.stroke();
  }
  pen.globalAlpha = 1;
}
