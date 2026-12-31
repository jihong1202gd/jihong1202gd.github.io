import { traitsOf } from '/docs/ako/actions.2714b64e72026e1c.js';
import { updateGeometry } from '/docs/ako/runtime/geometry-stream.ed8b2117bf18b8a9.js';
import { legacyFormation } from '/docs/ako/runtime/formation-options.46ce6e19c1281cbd.js';
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { ease, drillEnvelope, boulderFlightFrames, boulderLiftFrames } from '/docs/ako/geometry.eb39cfdfd1283f05.js';
import { mistArm, bindPaw, rotor, drillLift, FloorStroke, twistVines, blossom, handRose } from '/docs/ako/special-rig.2f6b74e1148cce30.js';
import { up, v, world, forward, yawRotation, at, normalizedRange, burstPhase, envelope, unitAxis, clawMistGap, mistScratch } from '/docs/ako/effects/space.ceaedec7a0191e44.js';

const zero = v(0, 0, 0);
const clawFingerCount = 3;
function felineMistMaterial(paw) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    toneMapped: false,
    uniforms: { strength: { value: 0 }, time: { value: 0 }, paw: { value: paw ? 1 : 0 } },
    vertexShader: `
      varying vec2 coord;
      void main(){
        coord=uv*2.0-1.0;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
      }`,
    fragmentShader: `
      varying vec2 coord;
      uniform float strength,time,paw;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float fog(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.0-2.0*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
          mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
      }
      float ellipse(vec2 p,vec2 c,vec2 r){return 1.0-length((p-c)/r);}
      float edge(vec2 p,vec2 a,vec2 b){
        vec2 d=b-a,v=p-a;
        return (d.x*v.y-d.y*v.x)/length(d);
      }
      void main(){
        float n=fog(coord*7.0+vec2(time*.12,-time*.45));
        float detail=fog(coord*19.0+vec2(-time*.16,time*.37));
        vec2 p=coord+vec2(n-.5,detail-.5)*.075;
        vec2 mirror=vec2(abs(p.x),p.y);
        vec2 a=vec2(.12,.39),b=vec2(.38,.33),c=vec2(.35,.86);
        float ears=min(edge(mirror,a,b),min(edge(mirror,b,c),edge(mirror,c,a)))*3.1;
        float head=ellipse(p,vec2(0,.28),vec2(.40,.30));
        float chest=ellipse(p,vec2(0,-.25),vec2(.59,.60));
        float arm=ellipse(p,vec2(0,-.02),vec2(.88,.95));
        float shape=mix(max(max(ears,head),chest),arm,paw);
        float mist=smoothstep(-.18,.32,shape+n*.15-.07);
        float grain=mix(.3,1.0,n*.68+detail*.32);
        float rim=(1.0-smoothstep(.05,.26,abs(shape)))*smoothstep(.36,.73,detail);
        float eye=smoothstep(0.0,.52,ellipse(mirror,vec2(.18,.31-.42*(mirror.x-.18)),vec2(.11,.033)))*(1.0-paw);
        vec3 tint=mix(vec3(.27,.016,.043),vec3(.88,.051,.15),detail*.6+rim*.4);
        tint=mix(tint,vec3(1.0,.54,.42),eye*.82);
        gl_FragColor=vec4(tint,strength*mist*(grain*.78+rim*.19+eye*.15));
      }`,
  });
}
function clawRibbonMaterial() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    toneMapped: false,
    uniforms: { strength: { value: 1 } },
    vertexShader: [
      'varying vec2 coord;',
      'void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    ].join('\n'),
    fragmentShader: [
      'varying vec2 coord; uniform float strength;',
      'void main(){',
      '  float d=abs(coord.y*2.0-1.0);',
      '  float taper=smoothstep(0.0,0.16,coord.x);',
      '  float core=1.0-smoothstep(0.02,0.30,d);',
      '  float hot=1.0-smoothstep(0.0,0.11,d);',
      '  float detail=sin(coord.x*103.0+sin(coord.x*41.0)*2.0)*0.08;',
      '  vec3 blood=mix(vec3(0.36,0.008,0.048),vec3(0.98,0.10,0.18),core+detail*(1.0-d));',
      '  vec3 light=mix(blood,vec3(1.0,0.86,0.76),hot*(0.74+0.26*coord.x));',
      '  gl_FragColor=vec4(light,strength*taper*(1.0-smoothstep(0.17,1.0,d)));',
      '}',
    ].join('\n'),
  });
}

// The enhanced string: mist claws, the boulder, the drill and the roses.
export class EnhancedEffects {
  constructor(fx) {
    this.fx = fx;
    this.felineMist = [];
    this.clawRibbons = [];
    this.claws = null;
    this.floorStrokes = [new FloorStroke(-1), new FloorStroke(1)];
  }
  clawOffsets() {
    if (this.claws) return this.claws;
    const scene = this.fx.assets.get('BloodClaws')?.scene;
    if (!scene) return null;
    this.claws = ['R', 'L'].map((side) => {
      const name = 'Claw_' + side;
      const attachment = scene.getObjectByName(name + '_ATTACH').position;
      const tips = Array.from({ length: clawFingerCount }, (_, i) =>
        scene
          .getObjectByName(name + '_TIP_' + (i + 1))
          .position.clone()
          .sub(attachment)
      );
      return { name, tips };
    });
    return this.claws;
  }
  mistPlane(index, position, rotation, width, height, opacity, clock) {
    let mesh = this.felineMist[index];
    if (!mesh) {
      mesh = new T.Mesh(new T.PlaneGeometry(), felineMistMaterial(index > 1));
      mesh.frustumCulled = false;
      mesh.renderOrder = 1;
      this.fx.group.add(mesh);
      this.felineMist[index] = mesh;
    }
    mesh.position.copy(position);
    mesh.quaternion.copy(rotation);
    mesh.scale.set(width, height, 1);
    mesh.material.uniforms.strength.value = opacity * (index < 2 ? 0.54 : 0.86);
    mesh.material.uniforms.time.value = clock * 0.13;
    if (index === 0) this.fx.sweeps.feline(position, rotation, width, height, opacity, clock);
    mesh.visible = true;
  }
  mistPaw(caster, hand, tip, index, size, opacity, frame, hit) {
    const { name, tips } = hand;
    const side = index === 0 ? 1 : -1;
    const shoulder = at(caster, side * 0.88, 2.37, 0.51);
    const handPoint = this.fx.view.akoRig?.grip(1 - index);
    const arm = mistArm(caster, shoulder, tip, hand, handPoint, index, size, frame, hit);
    const { attach, rotation } = arm;
    const midpoint = shoulder.clone().lerp(attach, 0.5);
    const length = shoulder.distanceTo(attach);
    const axis = unitAxis(shoulder, attach);
    const lateral = axis.clone().cross(this.fx.view.camera.position.clone().sub(midpoint)).normalize();
    const plane = new T.Quaternion().setFromRotationMatrix(
      new T.Matrix4().makeBasis(lateral, axis, lateral.clone().cross(axis))
    );
    this.mistPlane(index + 2, midpoint, plane, 1.33, length * 1.25 + 0.42, opacity, frame);
    const claws = this.fx.model('BloodClaws', attach, rotation, size, 0, { index });
    if (!claws) return;
    for (const offset of this.claws)
      claws.root.getObjectByName(offset.name).visible = offset === hand;
    if (size > 0) bindPaw(claws, arm, name);
  }
  clawRibbon(index, points, opacity) {
    const curve = new T.CatmullRomCurve3(points);
    const camera = this.fx.view.camera;
    const divisions = Math.max(2, (points.length - 1) * 2);
    const centerline = curve.getPoints(divisions);
    const positions = [],
      uvs = [],
      indices = [];
    for (const [i, point] of centerline.entries()) {
      const u = i / divisions;
      const tangent = centerline[Math.min(i + 1, divisions)]
        .clone()
        .sub(centerline[Math.max(0, i - 1)]);
      const side = tangent.cross(camera.position.clone().sub(point)).normalize();
      const halfWidth = 0.012 + 0.045 * Math.sin(u * Math.PI) ** 0.7;
      positions.push(
        ...point.clone().addScaledVector(side, -halfWidth),
        ...point.clone().addScaledVector(side, halfWidth)
      );
      uvs.push(u, 0, u, 1);
      if (i) {
        const p = i * 2;
        indices.push(p - 2, p - 1, p, p - 1, p + 1, p);
      }
    }
    let mesh = this.clawRibbons[index];
    if (!mesh) {
      mesh = new T.Mesh(new T.BufferGeometry(), clawRibbonMaterial());
      mesh.frustumCulled = false;
      mesh.renderOrder = 3;
      this.fx.group.add(mesh);
      this.clawRibbons[index] = mesh;
    }
    updateGeometry(mesh, { positions, uv: uvs, indices });
    this.fx.sweeps.scratch(centerline, index, opacity);
    mesh.material.uniforms.strength.value = opacity * 0.4;
    mesh.visible = true;
    return centerline;
  }
  paintClaws(state, frameAt) {
    const { p, f, actor } = state;
    const offsets = this.clawOffsets();
    if (!offsets) return;
    const strike = p.attacks[0].frame;
    const start = strike - 7,
      stop = strike + 2,
      fade = strike + 8;
    const origin = (state.cycleFrame ?? f) - f;
    const caster = f < start ? actor : (frameAt?.(origin + start)?.actor ?? actor);
    const setup = ease(normalizedRange(f, 5, start));
    const progress = normalizedRange(f, start, stop);
    const decay = 1 - ease(normalizedRange(f, stop, fade));
    const opacity = setup * decay;
    const body = at(caster, 0, 1.88, 0.6);
    this.mistPlane(0, body, yawRotation(caster.yaw), 3.85, 4.1, 0.93 * opacity, f);
    this.mistPlane(
      1,
      body.clone().addScaledVector(forward(caster.yaw), -0.31),
      this.fx.view.camera.quaternion,
      3.67,
      4.0,
      0.25 * opacity,
      f + 5
    );
    this.fx.used.add('FelineMist');
    this.fx.mute(this.fx.view.orb);
    const original = this.fx.view.attackEffects.impactNodes.mist;
    this.fx.mute(original?.strokes);
    this.fx.mute(original?.ribbons);
    for (const flare of original?.flares ?? []) this.fx.mute(flare);
    for (const [i, hand] of offsets.entries()) {
      const side = i === 0 ? 1 : -1;
      const tip = at(caster, 0.55 * side, 1.62, 0.78)
        .lerp(mistScratch(caster, side, progress), setup)
        .addScaledVector(forward(caster.yaw), -clawMistGap);
      this.mistPaw(
        caster,
        hand,
        tip,
        i,
        legacyFormation ? 0.54 * opacity : 0.54,
        opacity,
        f,
        strike
      );
    }
    if (progress <= 0 || decay <= 0) return;
    const samples = Math.max(2, Math.ceil(progress * 25));
    for (let i = 0; i < 2 * clawFingerCount; i++) {
      const side = i < clawFingerCount ? 1 : -1;
      const points = Array.from({ length: samples + 1 }, (_, j) =>
        mistScratch(caster, side, (progress * j) / samples, i % clawFingerCount)
      );
      const line = this.clawRibbon(i, points, 0.96 * decay);
      this.clawLines[i] = line;
      this.fx.view.attackEffects.path(i, line, 0.96 * decay, 0xb62b42, line);
      this.fx.mute(this.fx.view.attackEffects.paths[i]);
    }
  }
  heavyOpacity(instance, opacity) {
    if (!instance) return;
    if (!instance.fadeMaterials) {
      instance.fadeMaterials = new Map();
      instance.root.traverse((node) => {
        if (!node.material) return;
        for (const mat of [].concat(node.material)) {
          instance.fadeMaterials.set(mat, {
            opacity: mat.opacity,
            transparent: mat.transparent,
            depthWrite: mat.depthWrite,
          });
        }
      });
    }
    for (const [mat, initial] of instance.fadeMaterials) {
      const transparent = opacity < 1 || initial.transparent;
      if (mat.transparent !== transparent) {
        mat.transparent = transparent;
        mat.needsUpdate = true;
      }
      mat.opacity = initial.opacity * opacity;
      mat.depthWrite = opacity < 1 ? false : initial.depthWrite;
    }
  }
  heavy(state, frameAt) {
    const { p, f, actor, attack, form, mode, boulder } = state;
    const view = this.fx.view;
    const heading = forward(actor.yaw);
    const q = yawRotation(actor.yaw);
    if (p.actionId === 'enhanced.12') {
      if (f >= 5 && f < p.cuts[2]) {
        this.paintClaws(state, frameAt);
      }
      if (boulder) {
        const center = world(boulder);
        const rock = this.fx.model('Boulder', center, yawRotation(boulder.yaw), 1);
        if (rock) {
          rock.rig.deform.rotation.x = boulder.roll;
          this.fx.align(rock, rock.bounds.getCenter(v(0, 0, 0)), center);
          const contact = 1 - ease(boulder.lift / 0.32);
          if (contact) {
            const bounds = new T.Box3().setFromObject(rock.container);
            const liftFromGround = boulder.lift - bounds.min.y;
            rock.container.position.y += Math.max(liftFromGround * contact, -bounds.min.y);
            rock.container.updateMatrixWorld(true);
          }
          this.fx.mute(view.boulder);
          this.fx.mute(view.attackEffects.stone);
          view.attackEffects.paths[0].visible = false;
        }
        const release = p.attacks[1].frame - boulderFlightFrames;
        if (mode.n > 1 && f < release + 5) {
          const loose = f >= release;
          const bind = p.attacks[0].cancel;
          const lift = release - boulderLiftFrames;
          const unwind = normalizedRange(f, release, release + 5);
          const u = loose ? 0.64 + unwind * 0.36 : normalizedRange(f, bind, lift) * 0.64;
          const from = view.akoRig?.grip(0) ?? this.fx.rigHand(state, 0),
            end = center.clone();
          const prior = loose ? frameAt?.((state.cycleFrame ?? f) - f + release)?.boulder : null;
          if (prior) {
            const base = world(prior);
            this.fx.scatter(base, Math.atan2(base.x - from.x, base.z - from.z), unwind, 1.5);
            // Let the free coil finish the outward gesture before recoiling.
            const next = frameAt?.((state.cycleFrame ?? f) - f + release + 1)?.boulder;
            if (next) base.addScaledVector(world(next).sub(base), 1.6 * Math.sin(Math.PI * unwind));
            end.copy(base).lerp(from, ease(unwind * unwind));
          }
          if (rock && !loose)
            end.copy(new T.Box3().setFromObject(rock.container).getCenter(v(0, 0, 0)));
          // The uncoiled mesh extends past Socket.Target. Feed it out from the sleeve
          // before closing both coils, then retract the free end after release.
          if (f < lift) end.lerp(from, 1 - ease(normalizedRange(f, bind - 1, lift - 2)));
          const vine = this.fx.model(
            'ThornTether',
            from,
            q,
            1,
            u,
            { release },
            { from, end, unwind, wrap: ease(u / 0.52) * (1 - ease(unwind)) }
          );
          if (vine) {
            if (!vine.tendrilRig) {
              const wrap = ease(u / 0.52) * (1 - ease(unwind));
              const verticalScale = 0.42 + 1.04 * wrap;
              const reach = end
                .clone()
                .sub(from)
                .addScaledVector(up, -0.2 * verticalScale)
                .multiplyScalar(1 / 1.84);
              const depth = reach
                .clone()
                .cross(up)
                .normalize()
                .multiplyScalar(0.4 + 1.28 * wrap);
              const base = from.clone().addScaledVector(up, -0.15 * verticalScale);
              vine.container.matrixAutoUpdate = false;
              vine.container.matrix
                .makeBasis(reach, up.clone().multiplyScalar(verticalScale), depth)
                .setPosition(base);
              vine.container.updateMatrixWorld(true);
            }
            const line = [from, end];
            view.attackEffects.path(
              0,
              line,
              loose ? 0.64 * (1 - ease((f - release) / 5)) : 0.66,
              0xaf3a52,
              line
            );
            this.fx.mute(view.attackEffects.paths[0]);
          }
        }
      }
    }
    if (p.actionId === 'enhanced.34') {
      const start = p.attacks[0].frame;
      const wrist = view.akoRig?.grip(1) ?? this.fx.rigHand(state, 1);
      this.fx.collect(wrist, f, 9, start, 1.3);
      const active = form?.type === 'drill' && form.active;
      const charging = f >= 9 && f < start;
      const geometry = active
        ? form
        : charging
          ? frameAt?.((state.cycleFrame ?? f) - f + start)?.form
          : null;
      if (geometry?.type === 'drill') {
        const growth = active ? 1 : ease(normalizedRange(f, 9, start));
        const fade = 1 - ease(normalizedRange(f, p.attacks[0].cancel, p.attacks[0].cancel + 10));
        const turn = active ? 0 : actor.yaw - geometry.caster.yaw;
        const axis = world(geometry.axis).applyAxisAngle(up, turn).normalize();
        const center = active
          ? world(geometry.center)
          : world(geometry.center)
            .sub(world(geometry.caster))
            .applyAxisAngle(up, turn)
            .add(world(actor));
        const bounds = drillEnvelope(geometry);
        const size = legacyFormation ? Math.max(0.03, growth) : 1;
        if (charging) {
          // During the wind-up the rear of the cone rides just above the right
          // arm. Finish on the authored launch axis as the palm thrusts forward.
          const handTail = drillLift(wrist, actor, axis, normalizedRange(f, 9, start), growth);
          const held = handTail.addScaledVector(axis, geometry.depth * 0.5 * size);
          center.lerp(held, 1 - ease(normalizedRange(f, start - 9, start)));
        }
        // Charge and flight share angular velocity at release. The four
        // contacts modulate the light only, never the spin or travel.
        const charge = normalizedRange(f, 9, start);
        const spinTime = charging
          ? 0.5 * (start - 9) * charge * charge
          : 0.5 * (start - 9) + f - start;
        const roll = spinTime * 0.65;
        const coilPhase = (spinTime + start - 0.5 * (start - 9)) * 0.74;
        this.drillCoilPhase = coilPhase;
        const drillRotation = new T.Quaternion().setFromUnitVectors(up, axis);
        const body = this.fx.model('BloodDrill', center, drillRotation, 1);
        if (body) {
          const shape = body.bounds.getSize(v(0, 0, 0));
          body.container.scale
            .set(
              (geometry.radius * 1.45) / shape.x,
              geometry.depth / shape.y,
              (geometry.radius * 1.45) / shape.z
            )
            .multiplyScalar(size);
          // The authored spin axis runs through the two markers. The asymmetric
          // helix makes the bounding-box midpoint wobble as the drill rotates.
          const head = body.root.getObjectByName('BloodDrill_TIP');
          const tail = body.root.getObjectByName('BloodDrill_LAUNCH');
          const pivot =
            head && tail
              ? head.position.clone().lerp(tail.position, 0.5)
              : body.bounds.getCenter(v(0, 0, 0));
          this.fx.align(body, pivot, center);
          rotor(body, pivot, roll);
          if (legacyFormation) this.heavyOpacity(body, fade);
          this.fx.mute(view.drill);
        }
        const tip = center.clone().addScaledVector(axis, geometry.depth * 0.5 * size);
        const spiralSize = v(
          bounds.depth / 1.555,
          bounds.radius / 0.956,
          bounds.radius / 0.956
        ).multiplyScalar(size);
        // Match drillSpiral's world-space helix without adding a second,
        // independently looping rotation from the asset.
        const tangent = up.clone().cross(axis).normalize();
        const normal = axis.clone().cross(tangent);
        const spiralRotation = new T.Quaternion().setFromRotationMatrix(
          new T.Matrix4().makeBasis(axis, tangent, normal)
        );
        const wrap = this.fx.model('DrillSpiral', tip, spiralRotation, spiralSize, 0);
        if (wrap) {
          const socket = wrap.sockets.get('socketdrilltip');
          rotor(
            wrap,
            socket ? wrap.container.worldToLocal(socket.getWorldPosition(v(0, 0, 0))) : zero,
            -coilPhase,
            'x'
          );
          if (socket) {
            wrap.container.position.add(tip.clone().sub(socket.getWorldPosition(v(0, 0, 0))));
            wrap.container.updateMatrixWorld(true);
          }
          if (legacyFormation) this.heavyOpacity(wrap, fade);
          this.fx.mute(view.drillAura);
          this.fx.mute(view.attackEffects.drillRibbon);
          this.fx.mute(view.attackEffects.paths[0]);
          if (charging) {
            const strand = Array.from({ length: 28 }, (_, i) => {
              const t = i / 27,
                angle = t * 5 * Math.PI - coilPhase;
              const radius = geometry.radius * (1 - t) * growth;
              return center
                .clone()
                .addScaledVector(axis, geometry.depth * (t - 0.5) * size)
                .addScaledVector(tangent, Math.cos(angle) * radius)
                .addScaledVector(normal, Math.sin(angle) * radius);
            });
            view.attackEffects.path(0, strand, 0.24 + 0.6 * growth, 0xb62b42, strand);
          } else this.fx.mute(view.attackEffects.paths[1]);
        }
      }
      const cross = p.attacks[1];
      if (mode.n > 1 && f >= p.cuts[2] && f < cross.cancel) {
        // The strip texture grows from its bottom edge. In the floor plane
        // its local +Y must point forward, toward the two slash tracks.
        const trail = normalizedRange(f, p.cuts[2], cross.frame);
        this.fx.sprite(
          'BloodFloorLink',
          at(actor, 0, 0.038, 0.09),
          2.34,
          5.45,
          trail,
          0.94 * (1 - ease(normalizedRange(f, cross.cancel - 4, cross.cancel))),
          { floor: true, yaw: Math.PI + actor.yaw }
        );
        const tick = cross.ticks.findLast((value) => value <= f);
        if (tick !== undefined && f < tick + 8) {
          const age = f - tick;
          if (age < 5) this.fx.scatter(at(actor, 0, 0.22, 4.5), actor.yaw, age / 5, 1.15);
          for (const line of view.attackEffects.paths.slice(0, 3)) this.fx.mute(line);
        }
      }
    }
  }
  roses(state) {
    const { p, f, actor } = state;
    if (!traitsOf(p.actionId).blooms) return;
    const outro = p.actionId === 'outro';
    const beats = p.attacks[0].ticks ?? [p.attacks[0].frame];
    const ratio = outro ? normalizedRange(f, 15, 60) : normalizedRange(f, 0, 35);
    const growth = (p.actionId === 'enhanced.5' && f < 34) || (p.actionId === 'outro' && f >= 15 && f < 59);
    const rig = this.fx.view.akoRig;
    if (outro && f < 24) {
      const phase = normalizedRange(f, 0, 24);
      this.fx.sprite(
        'BloodAura',
        at(actor, 0, 0.82, 0.06),
        2.9,
        1.76,
        phase,
        0.35 * envelope(phase, 0.18, 0.62)
      );
    }
    if (growth) {
      const root = at(actor, 0, 0.019, 0);
      // Follow the torso turn from the animated shoulder line. Keep the
      // foot centre and the animation's intrinsic winding independent.
      const angle = yawRotation(actor.yaw);
      let beat = 0;
      if (outro) {
        const left =
          rig?.root.getObjectByName('mixamorigLeftArm') ??
          rig?.root.getObjectByName('mixamorig:LeftArm');
        const right =
          rig?.root.getObjectByName('mixamorigRightArm') ??
          rig?.root.getObjectByName('mixamorig:RightArm');
        if (left && right) {
          const shoulder = left
            .getWorldPosition(v(0, 0, 0))
            .sub(right.getWorldPosition(v(0, 0, 0)));
          angle.setFromAxisAngle(up, Math.atan2(-shoulder.z, shoulder.x));
        }
        this.departureAngle = 2 * Math.atan2(angle.y, angle.w);
        for (const hit of beats) beat = Math.max(beat, 1 - ease(Math.abs(f - hit) / 3));
      }
      const size = outro ? 1.04 + 0.12 * beat : 0.84;
      const spiral = this.fx.model('RoseThornSpiral', root, angle, size, ratio);
      if (spiral) twistVines(spiral, f, beats, outro);
      const sockets = spiral ? [...spiral.sockets.values()] : [];
      for (const [order, index] of [1, 4, 7, 10, 13].entries()) {
        const start = 0.14 + order * 0.13;
        const open = ease(normalizedRange(ratio, start, start + 0.21));
        if (!sockets[index] || open <= 0) continue;
        const atBlossom = sockets[index].getWorldPosition(v(0, 0, 0));
        const rose = this.fx.model(
          'BloodRose',
          atBlossom,
          angle.clone().multiply(yawRotation(index)),
          (legacyFormation ? 0.1 + 0.68 * open : 0.78) * size,
          open,
          { index, start: outro ? 15 + 45 * start : 35 * start }
        );
        blossom(rose, atBlossom, open, 0.11 * Math.sin(index + ratio * 4), -0.19 * beat);
      }
      this.fx.sprite(
        'BloodAura',
        at(actor, 0, 0.82, 0),
        3.48,
        2.38,
        ratio,
        0.72 * envelope(ratio, 0.26, 0.82),
        { order: 1 }
      );
      if (outro && beat > 0) {
        this.fx.sprite(
          'BloodAura',
          at(actor, 0, 0.96, 0),
          3.55 + 0.42 * beat,
          2.12,
          0.48 + 0.21 * beat,
          0.43 * beat,
          { order: 1 }
        );
      }
    }
    if (p.actionId === 'enhanced.5' && f >= 33 && f < 49) {
      const u = normalizedRange(f, 33, 49);
      const reach = state.form?.radius ?? p.attacks[0].radius;
      this.fx.sprite(
        'BloodBloom',
        at(actor, 0, 1.05, 0),
        reach * 1.65,
        reach * 1.02,
        burstPhase(6 / 11, u),
        0.94 * (1 - ease((u - 0.53) / 0.47))
      );
    }
    if (p.actionId === 'enhanced.5' && f >= 56 && !state.done) {
      const hand = rig?.grip(0) ?? this.fx.rigHand(state, 0);
      const rose = this.fx.model('BloodRose', hand, yawRotation(actor.yaw), 0.83, 0);
      handRose(rose, hand, rig, f);
    }
    if (p.actionId === 'outro' && f >= 82 && f < 100) {
      this.fx.sprite(
        'BloodFade',
        at(actor, 0, 1.07, 0),
        2.21,
        2.31,
        normalizedRange(f, 82, 100),
        0.65 * (state.outroAlpha ?? 1)
      );
    }
  }
  begin() {
    this.clawLines = [];
    for (const mesh of [...this.clawRibbons, ...this.felineMist]) mesh.visible = false;
  }
  dispose() {
    for (const mesh of [...this.clawRibbons, ...this.felineMist]) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }
}
