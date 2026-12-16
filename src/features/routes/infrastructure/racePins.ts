import type { Point, Track } from "../domain/track";

// Map coordinates in half-resolution units, on a 920 × 1000 drawing area.
// Only the head moves. The tip stays on the first or last recorded point.
export function drawRacePins(ctx: CanvasRenderingContext2D, track: Track, position: (point: Point) => Point) {
  const last = track.segments[track.segments.length - 1];
  const tips = [position(track.segments[0][0]), position(last[last.length - 1])];
  const radius = 28;
  const reach = 55;
  const margin = radius + 4;
  const lines = track.segments.map(segment => segment.map(position));
  function clearance(x: number, y: number) {
    let distance = margin + 9;
    for (const line of lines) {
      for (let i = 1; i < line.length; i++) {
        const [a, b] = line[i - 1], [c, d] = line[i];
        if (x < Math.min(a,c)-distance || x > Math.max(a,c)+distance ||
            y < Math.min(b,d)-distance || y > Math.max(b,d)+distance) continue;
        const dx = c-a, dy = d-b;
        const t = Math.max(0, Math.min(1, ((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy || 1)));
        distance = Math.min(distance, Math.hypot(x-a-t*dx, y-b-t*dy));
      }
    }
    return distance;
  }
  // Prefer upright pins, then lean away from roads carrying the route.
  const choices = tips.map(([x,y]) => [0,-20,20,-42,42,-55,55,-65,65].map(degrees => {
    const angle = degrees * Math.PI / 180;
    const cx = x + Math.sin(angle) * reach, cy = y - Math.cos(angle) * reach;
    const clipped = cx < margin+8 || cy < margin+8 || cx > 920-margin-8 || cy > 1000-margin-8;
    return { cx, cy, angle, cost: clipped ? Infinity : Math.abs(degrees)/2 + (margin+9-clearance(cx,cy)) };
  }));
  const pairs = choices[0].flatMap(a => choices[1].map(b => {
    const gap = Math.hypot(a.cx-b.cx, a.cy-b.cy);
    const crossing = (a.cx-b.cx)*(tips[0][0]-tips[1][0]) + (a.cy-b.cy)*(tips[0][1]-tips[1][1]) < 0;
    const obscuresTip = tips.some(([x,y], i) => {
      const other = i ? a : b;
      return Math.hypot(x-other.cx, y-other.cy) < margin + 14;
    });
    return { heads: [a,b], cost: a.cost+b.cost + (obscuresTip ? 300 : 0) + (gap < 2*margin+5 ? 1000 : 0) + (crossing ? 200 : 0) };
  }));
  const { heads } = pairs.reduce((best, p) => p.cost < best.cost ? p : best);
  heads.forEach(({ cx, cy, angle }, index) => {
    const color = "#e32430";
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    if (index === 0) {
      // MapMarkerIcon supplied by the customer, scaled around (12, 9)
      // so its exact (12, 20.5) tip remains anchored to the course start.
      const scale = reach / 11.5;
      ctx.scale(scale, scale);
      ctx.beginPath();
      ctx.moveTo(0, 11.5);
      ctx.bezierCurveTo(0, 11.5, -6, 4.5, -6, 0);
      ctx.bezierCurveTo(-6, -3.31, -3.31, -6, 0, -6);
      ctx.bezierCurveTo(3.31, -6, 6, -3.31, 6, 0);
      ctx.bezierCurveTo(6, 4.5, 0, 11.5, 0, 11.5);
      ctx.closePath();
      ctx.lineCap = ctx.lineJoin = "round";
      // A narrow white halo keeps the red outline legible on every theme.
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2.8;
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 2.5, 0, 2 * Math.PI);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.restore();
      return;
    }
    ctx.beginPath();
    ctx.moveTo(0, reach);
    ctx.bezierCurveTo(-6, 44, -radius, 17, -radius, 0);
    ctx.arc(0, 0, radius, Math.PI, 2*Math.PI);
    ctx.bezierCurveTo(radius, 17, 6, 44, 0, reach);
    ctx.closePath();
    ctx.lineJoin = "round";
    ctx.lineWidth = 6;
    ctx.strokeStyle = "rgba(0,0,0,.4)";
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#fff";
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.rotate(-angle);
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, 2*Math.PI);
    ctx.fillStyle = "#fff";
    ctx.fill();
    ctx.clip();
    ctx.fillStyle = "#080808";
    for (let row = -2; row < 2; row++)
      for (let col = -2; col < 2; col++)
        if ((row + col) % 2 === 0) ctx.fillRect(10*col, 10*row, 10, 10);
    ctx.restore();
  });
}
