import { traitsOf } from '/docs/ako/actions.c9deae948f76b599.js';
import { ImpactHistory } from '/docs/ako/frame-source.2181f535fd432696.js';

// One packet per integer sample. Fractional drawing is confined to the diagram,
// so it cannot replay contacts, spend resources or reselect a cut.
export class FramePresenter {
  #history = new ImpactHistory();
  #last;
  #ports;
  #side;
  #drawnAt;
  // A second submission on the same catch-up refresh can replace the
  // previous bitmap before the compositor has had a chance to use it.
  get finishing() {
    return !!this.#side;
  }
  get sceneChange() {
    return this.#side?.sceneChange === true;
  }
  drop() {
    this.#side = undefined;
  }
  #finish(route) {
    const side = this.#side;
    if (!side) return;
    this.drop();
    if (side.packet.route === route) side.paint();
  }
  #trails = [];
  #impacts = [];
  constructor(ports) {
    this.#ports = ports;
  }
  present(session, advance = false, transportOnly = false) {
    const p = this.#ports;
    this.#finish(session.route);
    const inBetween =
      advance &&
      session.running &&
      this.#last?.route === session.route &&
      this.#last.time.cursorF === session.tick;
    const packet = inBetween ? this.#last : session.sample();
    const { route, state, time } = packet;
    const motion = p.motion();
    if (motion?.asynchronous) {
      // The last complete sample has already been acknowledged. The next
      // clock tick only changes the play/replay state; it is not a second hit.
      if (
        advance &&
        !session.running &&
        this.#last?.route === route &&
        this.#last.time.cursorF === time.cursorF &&
        motion.receipt?.frame === time.cursorF
      ) {
        p.timeline(packet);
        return;
      }
      if (inBetween && motion.receipt?.frame === time.cursorF) {
        // A 1x diagram uses the delivered 60 Hz sample. High-refresh displays
        // can call us two or three more times before the next integer tick.
        // Keep fractional slow motion, seeks and all integer commits.
        if (session.speed === 1) return;
        // Slow motion holds the same integer sample for several refreshes.
        // Keep the fractional trail at the source cadence. This never
        // suppresses an integer sample, a seek, a cue or a branch change.
        if (session.speed > 0 && Math.abs(session.frame - this.#drawnAt) + 0.000001 < session.speed)
          return;
        this.#drawnAt = session.frame;
        const pose = motion.receipt.pose;
        const trails = motion.receipt?.trails ?? [];
        const draw = route.read(session.frame);
        p.diagram.present(packet, {
          state: draw,
          pose,
          trails,
          impacts: this.#impacts,
          interpolating: true,
        });
        return;
      }
      const fraction =
        advance && session.running && session.frame > time.cursorF ? session.frame : time.cursorF;
      motion.submit(
        packet,
        fraction,
        advance,
        ({ pose, trails, place }) => {
          // Commit all layers from one completed sample, even under backpressure.
          const same =
            transportOnly &&
            this.#last?.route === packet.route &&
            this.#last.time.cursorF === time.cursorF &&
            motion.receipt?.fraction === time.cursorF &&
            !session.event &&
            this.#last.active === packet.active &&
            this.#last.cut === packet.cut;
          const redrawTrail = same && this.#drawnAt !== time.cursorF;
          const prior = this.#last;
          // Returning from a cinematic brings the HUD, labels, storyboard,
          // legend and stats back together. Reserve a display opportunity on
          // the last authored sample; never move a cue to another sample.
          const film = traitsOf(state.p.actionId).isCutscene && !state.done;
          const restore =
            prior?.route === route &&
            traitsOf(prior.state.p.actionId).isCutscene &&
            !prior.state.done &&
            !film;
          const lastFilm = film && state.f + 1 === (state.motionEnd ?? route.last);
          const sceneChange =
            lastFilm ||
            (prior?.route === packet.route &&
              (prior.cut !== packet.cut ||
                prior.pilotId !== packet.pilotId ||
                prior.state.p.move !== packet.state.p.move ||
                prior.state.swapped !== state.swapped ||
                prior.state.prelude !== state.prelude));
          this.#last = packet;
          this.#drawnAt = fraction;
          // The surface already acknowledged this exact integer. Toggling
          // playback changes its controls, never the pose or the contact set.
          if (same) {
            // The board, hit list and HUD have already been committed. Restore
            // only a fractional slow-motion trail when pausing between integers.
            if (redrawTrail)
              p.diagram.present(packet, {
                state,
                pose,
                trails,
                impacts: this.#impacts,
                interpolating: true,
              });
            p.timeline(packet);
            return;
          }
          const draw = fraction === time.cursorF ? state : route.read(fraction);
          this.#impacts = this.#history.collect(packet);
          const impacts = this.#impacts;
          const steady =
            advance &&
            session.running &&
            session.speed === 1 &&
            motion.receipt?.frame === time.cursorF &&
            p.hasSpareTick();
          const split = restore && steady;
          // Request each dependent view from the same acknowledged pose.
          // Separate delivery from DOM updates. A late result must not
          // invalidate layout half way through a new bitmap submission.
          const views = () => {
            p.diagram.present(packet, { state: draw, pose, trails, impacts, interpolating: false });
            p.storyboard(packet);
            p.timeline(packet);
          };
          if (steady) views();
          if (split) {
            place?.();
            p.hud(packet);
          }
          const paint = () => {
            if (!split) place?.();
            if (steady) p.flushViews();
            else views();
            if (!split) p.hud(packet);
            p.specs(packet);
          };
          // At high refresh rates the same display callback runs between
          // integer samples. Finish that packet there before any later
          // submission. The 3D track still uses every authoritative sample.
          if (steady) {
            this.#side = { packet, paint, sceneChange };
          } else paint();
        },
        session.running && session.speed > 0
      );
      return;
    }
    if (!inBetween) {
      this.#last = packet;
      this.#impacts = this.#history.collect(packet);
      const poseAt = state.prelude
        ? (local) => route.read(time.cursorF - state.f + local)
        : route.read;
      motion?.paint(state, poseAt, this.#impacts);
      this.#trails = motion?.diagramTrails() ?? [];
    }
    const drawSample =
      advance && session.running && session.frame > time.cursorF
        ? route.read(session.frame)
        : state;
    const pose = motion?.diagramPose(
      drawSample !== state || inBetween ? drawSample : null,
      drawSample.p.page
    );
    p.diagram.present(packet, {
      state: drawSample,
      pose,
      trails: this.#trails,
      impacts: this.#impacts,
      interpolating: inBetween,
    });
    if (inBetween) return;
    p.hud(packet);
    p.storyboard(packet);
    p.specs(packet);
    p.timeline(packet);
  }
}

// Each view has its own single pending delivery. Synchronous draws, pauses
// and seeks bypass staging. Even a burst of two deliveries consumes the
// earlier frame first. Discard only superseded route generations.
export class DisplaySlot {
  constructor(owner, paint) {
    this.owner = owner;
    this.paint = paint;
  }
  offer(packet, extra) {
    if (packet.route !== this.owner.route()) return;
    if (!this.owner.staging()) {
      this.clear();
      this.paint(packet, extra);
      return;
    }
    if (this.packet) this.flush();
    this.packet = packet;
    this.extra = extra;
  }
  flush() {
    const { packet, extra } = this;
    if (!packet) return;
    this.clear();
    if (packet.route === this.owner.route()) this.paint(packet, extra);
  }
  clear() {
    this.packet = this.extra = undefined;
  }
}
