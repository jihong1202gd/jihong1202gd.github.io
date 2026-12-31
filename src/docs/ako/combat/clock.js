// One millisecond clock for frame boundaries, button edges and hold deadlines.
// The tolerance covers floating-point arithmetic only (0.1 ns for ordinary
// session clocks). A real input even one microsecond late stays on the next tick.
export function due(at, now) {
  return (
    at <= now ||
    at - now <= Math.max(1e-7, 2 * Number.EPSILON * Math.max(Math.abs(now), Math.abs(at)))
  );
}
