// Private diagram producer. It has no presentation clock or document access.
// A miss simply falls back to the original drawing in the sheet.
import { FrameSource, catalog, ImpactHistory } from '/docs/ako/frame-source.2181f535fd432696.js';
import { createDiagramPresenter } from '/docs/ako/diagram-presenter.6aa2d4e0b446c244.js';

const source = new FrameSource(),
  history = new ImpactHistory();
let screen, plot, route, frame, out;
function prepare(m) {
  screen = new OffscreenCanvas(m.width, m.height);
  const context = screen.getContext('2d', { willReadFrequently: true });
  if (!context) throw Error('Missing offscreen drawing');
  plot = createDiagramPresenter({
    canvas: {
      getContext: () => context,
      setAttribute: (attr, value) => {
        out.aria = value;
      },
    },
    panel: {
      get dataset() {
        return out.data;
      },
    },
    $: (key) => (out.labels[key] ??= {}),
    query: () => ({ parentElement: out.aim }),
    trace: (_state, _read, from, to) =>
      frame.traces?.find((t) => t.from === from && t.to === to)?.points,
    markBlinkOutcome: () => {
      out.blink = true;
    },
    font: m.font,
  });
}
function render(m) {
  if (!screen || screen.width !== m.width || screen.height !== m.height) prepare(m);
  if (route?.key !== m.key) {
    const scene = catalog.scene(m.page, { stance: m.stance, path: m.path });
    route = source.route(scene, m.modeId, m.branch);
    if (route.key !== m.key) throw Error('Diagram route mismatch');
  }
  plot.setPage(m.page);
  const packet = source.sample(route, m.frame);
  frame = m;
  out = { data: {}, labels: {}, aim: {} };
  plot.present(packet, {
    state: packet.state,
    impacts: history.collect(packet),
    pose: m.pose,
    trails: m.trails,
    interpolating: false,
  });
  const bitmap = screen.transferToImageBitmap();
  try {
    self.postMessage({ ...out, id: m.id, bitmap }, [bitmap]);
  } catch (error) {
    bitmap.close();
    throw error;
  } finally {
    frame = out = null;
  }
}
self.onmessage = async ({ data: m }) => {
  try {
    if (m.op === 'font') {
      const face = new FontFace(m.family, m.src, { weight: m.weight });
      self.fonts.add(await face.load());
      self.postMessage({ op: 'online' });
    } else render(m);
  } catch (error) {
    self.postMessage({ op: 'offline', reason: String(error) });
  }
};
