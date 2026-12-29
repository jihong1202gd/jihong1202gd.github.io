// This adapter only reads simulation data. A shot's frozen destination is
// distinct from the current target. Every point is expressed in take space.
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
const clamp = T.MathUtils.clamp;
const v = () => new T.Vector3();
const local = (p, m) =>
  v()
    .set(p.x, p.y ?? 0, p.z)
    .applyMatrix4(m);
const hold = (form, m) => ({
  center: local(form.center, m),
  axis: v().copy(form.axis).transformDirection(m),
});
function targetInReach(s, m, step) {
  const base = local(s.actor, m);
  const spec = step === 4 ? s.p.attacks[1] : s.p.attacks[0];
  const reach = spec?.radius ?? spec?.depth ?? 5;
  // The fourth cut is rooted in a box, never follow someone outside it.
  const volume = step === 4 ? Math.min(reach, 1 + reach * 0.5) : reach;
  const aim = s.target ? local(s.target, m) : base.clone().add(v().set(0, 0, volume));
  const distance = aim.z - base.z;
  const width = spec?.width ?? volume;
  if (distance < 0 || distance > volume + 1 || Math.abs(aim.x - base.x) > width * 0.5 + 1)
    return base.add(v().set(0, 0, volume));
  aim.x = base.x + clamp(aim.x - base.x, -width * 0.5, width * 0.5);
  aim.z = base.z + clamp(distance, 0.6, volume);
  return aim;
}
export function projectContact(s, take, m) {
  const { step } = take,
    actor = local(s.actor, m);
  const projected = { actor, target: targetInReach(s, m, step) };
  if (step === 2 && s.impact) projected.landing = local(s.impact, m);
  if ((step === 3 || step === 4) && s.drillProjection?.axis)
    projected.drill = hold(s.drillProjection, m);
  if (step === 3 && !projected.drill)
    projected.drill = { center: v().set(0, 1.13, 5), axis: v().set(0, -0.05, 5).normalize() };
  return projected;
}
