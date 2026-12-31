// 4타 콘티 5컷의 자세 숫자. 멈춘 자세(still4.js)와 움직임(four.js)이 함께 쓴다. 이펙트는 여기에 넣지 않는다
// 세계 방향(x 아코 왼쪽, y 위, z 앞)을 가슴 기준 [바깥, 위, 앞]으로 바꾼다. side: 왼팔 1, 오른팔 -1
const R = Math.PI / 180,
  rx = (v, a) => {
    const c = Math.cos(a),
      s = Math.sin(a);
    return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c];
  },
  ry = (v, a) => {
    const c = Math.cos(a),
      s = Math.sin(a);
    return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c];
  },
  rz = (v, a) => {
    const c = Math.cos(a),
      s = Math.sin(a);
    return [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]];
  };
export const local = ([p, y, t, s], side, v) => {
  const q = ry(rz(rx(ry(v, -y * R), -p * R), -s * R), -t * R);
  return [q[0] * side, q[1], q[2]];
};
export const free = (chest, side, dir, len = 0.75, from = [0.17, 0.06, -0.01]) => {
  const n = Math.hypot(...dir),
    d = local(chest, side, dir);
  return d.map((x, i) => +(from[i] + (x / n) * len).toFixed(3));
};
// 어깨에서 dir로 len만큼 뻗은 손이 쥘 손잡이 자리: 가슴 중심에서 [방향, 높이, 거리]
export const world = ([p, y, t, s], v) => ry(rx(rz(ry(v, t * R), s * R), p * R), y * R);
export const grip = (chest, side, dir, len = 0.52, from = [0.17, 0.06, -0.01]) => {
  const n = Math.hypot(...dir),
    b = world(chest, [from[0] * side, from[1], from[2]]),
    v = dir.map((x, i) => b[i] + (x / n) * len),
    L = Math.hypot(...v);
  return [Math.atan2(v[0], v[2]) / R, Math.asin(v[1] / L) / R, L].map((x) => +x.toFixed(3));
};
const palm = (chest, side, tip, face) => [
  ...local(chest, side, tip),
  ...local(chest, side, face),
  1,
];
// 가슴은 팔과 무기에서, 골반은 두 발에서 나온다(combo-rig.js). tilt는 다리에서 나온 골반에 더하는 [숙임, 비틂, 옆기울기]
// 콘티 그림에서 잰 관절 자리에 맞춘 값(fit4.cjs). 팔은 어깨에서 손목까지의 세계 방향 [방향, 높이]로 적는다. 0 앞, 90 아코 왼쪽
// 가슴은 팔과 무기에서, 골반은 두 발에서 나온다(combo-rig.js). tilt는 다리에서 나온 골반에 더하는 [숙임, 비틂, 옆기울기]
export const dir = ([a, e]) => [
  Math.sin(a * R) * Math.cos(e * R),
  Math.sin(e * R),
  Math.cos(a * R) * Math.cos(e * R),
];
export const P = [
 {pelvis:[0.374,1.075,1.223],tilt:[9.975,-27.704,-2.254],chest:[-16.025,-53.77,2.675],head:[13,38,-4],armL:[13.011,-0.951],armR:[190.72,-38.458],footL:[0.519,1.048],liftL:[36.269],yawL:[-9.875],footR:[0.02,1.3],liftR:[0],yawR:[3.08],kneeL:[0.188],kneeR:[1.949]},
 {pelvis:[-0.34,0.985,0.952],tilt:[-2.937,-18.059,7.723],chest:[37.449,92.339,-16.153],head:[18,66,-8],armL:[124.876,-57.038],armR:[32.633,-0.915],footL:[-0.381,0.452],liftL:[6],yawL:[73.378],footR:[0.02,1.3],liftR:[0],yawR:[66.893],kneeL:[0.683],kneeR:[1.312]},
 {pelvis:[0.467,0.889,1.797],tilt:[13.034,25.479,4.462],chest:[-20.85,-60.54,7.893],head:[4,42,8],armL:[28.174,36.489],armR:[200.631,-35.569],footL:[0.795,2.273],liftL:[0],yawL:[-52.76],footR:[0.02,1.3],liftR:[-13.335],yawR:[-60.488],kneeL:[-0.969],kneeR:[1.159]},
 {pelvis:[-0.045,1.092,1.535],tilt:[12.343,-5.226,3.73],chest:[-4.772,-31.528,2.534],head:[3,-14,4],armL:[85.493,-59.277],armR:[-20,-60],footL:[0.243,1.81],liftL:[0],yawL:[10.583],footR:[-0.17,1.36],liftR:[0],yawR:[-47.744],kneeL:[0.921],kneeR:[2.66]},
 {pelvis:[-0.059,1.094,1.401],tilt:[3.683,-22.847,0.264],chest:[0.998,-24.578,-2.674],head:[10,-3,9],armL:[-40,-62],armR:[10,-65],footL:[0.026,1.369],liftL:[5],yawL:[10.164],footR:[-0.06,1.52],liftR:[0],yawR:[-7.527],kneeL:[0.305],kneeR:[1.805]},
];
export function make(i, p) {
  const ch = [p.chest[0], p.chest[1], 0, p.chest[2]],
    foot = (q, l) => [q[0], 0.05, q[1], l[0]],
    L = dir(p.armL),
    A = dir(p.armR),
    s = {
      pelvis: p.pelvis,
      tilt: p.tilt,
      chest: ch,
      head: [p.head[0], p.head[1], 0, p.head[2]],
      footL: foot(p.footL, p.liftL),
      footR: foot(p.footR, p.liftR),
      yawL: p.yawL,
      yawR: p.yawR,
      kneeL: p.kneeL,
      kneeR: p.kneeR,
      followL: [0],
      followR: [0],
      holdR: [0],
      grip: [270, -60, 0.7],
      blade: [270, -60],
    };
  return Object.assign(
    s,
    [
      // 1. 검이 흩어진 피가 머리 위를 넘어와 왼손 위에 혈액구로 모임. 등을 돌리고 걷듯이 선 채, 오른팔은 뒤 아래로 뻗어 균형을 잡음
      () => ({
        handL: free(ch, 1, L, 0.6),
        handR: free(ch, -1, A),
        openL: palm(ch, 1, [0.05, 0.42, 0.9], [0, 0.9, -0.42]),
        openR: palm(ch, -1, [0.05, -0.35, -0.93], [0.6, -0.75, 0.25]),
        shL: [4, 8],
        poleL: [0.4, -0.9, -0.1],
        poleR: [0.6, -0.4, -0.7],
        curlL: [0.22],
        curlR: [0.08],
        flare: [8],
      }),
      // 2. 타격 A: 두 발끝과 몸을 왼쪽으로 돌리며 낮추고, 왼손의 채찍을 뒤 아래로 휘둘러 앞을 크게 감음. 오른팔은 앞으로 뻗어 균형을 잡음
      () => ({
        holdL: [1],
        slideL: [0],
        grip: grip(ch, 1, L, 0.6),
        blade: [142, -14],
        palmL: [...local(ch, 1, [-0.1, -0.1, 1]), 1],
        handR: free(ch, -1, A),
        openR: palm(ch, -1, [-0.05, 0.1, 0.98], [0.95, 0.1, 0.15]),
        poleL: [0.4, -0.4, -0.8],
        poleR: [0.3, -0.9, -0.3],
        curlL: [1],
        curlR: [0.05],
        tuckL: [0.35, 0.4, 1.6],
        flare: [14],
      }),
      // 3. 타격 B: 왼발을 앞으로 크게 내디디며 다시 등을 돌리고, 채찍 쥔 왼손을 앞 위로 끝까지 휘둘러 올림
      () => ({
        holdL: [1],
        slideL: [0],
        grip: grip(ch, 1, L, 0.6),
        blade: [8, 84],
        palmL: [...local(ch, 1, [-1, 0, 0.2]), 1],
        handR: free(ch, -1, A),
        openR: palm(ch, -1, [0.05, -0.35, -0.93], [0.6, -0.75, 0.25]),
        shL: [8, 4],
        poleL: [0.6, -0.3, -0.7],
        poleR: [0.6, -0.4, -0.7],
        curlL: [1],
        curlR: [0.06],
        tuckL: [0.35, 0.4, 1.6],
        flare: [12],
      }),
      // 4. 채찍이 말려 다시 검이 됨. 오른다리에 체중을 싣고 서서, 왼손의 검을 왼쪽 아래로 털며 싸늘하게 내려다봄
      () => ({
        holdL: [1],
        slideL: [0.05],
        followL: [1],
        followR: [1],
        grip: grip(ch, 1, L, 0.56),
        blade: [72, -29],
        palmL: [...local(ch, 1, [-0.15, -0.1, 1]), 1],
        roll: [0],
        handR: [0.05, -0.33, 0.2],
        openR: [-0.95, -0.15, 0.1, -0.1, 0.1, -1, 1],
        poleR: [0.8, -0.3, -0.5],
        poleL: [0.6, -0.4, -0.7],
        curlL: [1],
        curlR: [0.2],
        tuckL: [0.3, 0.35, 1.6],
        flare: [5],
      }),
      // 5. 다시 두 손을 모으고 고개를 갸웃하며 웃지만, 참는 것이 한계에 가깝다
      () => ({
        handL: [0.095, -0.41, 0.28],
        handR: [-0.055, -0.43, 0.325],
        openL: [-0.5, -0.84, 0.2, -0.15, -0.15, -1, 1],
        openR: [-0.32, -0.92, 0.22, -0.1, -0.2, -1, 1],
        shL: [4, 8],
        shR: [4, 8],
        poleL: [0.7, -0.3, -0.6],
        poleR: [0.7, -0.3, -0.6],
        curlL: [0.2],
        curlR: [0.2],
        flare: [3],
        tuckL: [0, 0.1, 0.4],
        tuckR: [0, 0.1, 0.4],
      }),
    ][i]()
  );
}
export const stills = P.map((p, i) => make(i, p));
