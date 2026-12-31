// The stage of the free practice page: violet dusk, a compass ring around
// the opponent's mark and a lit edge at the end of the floor.
export const look = {
  id: 'dusk',
  tone: 'vec3(19.,19.,31.) + vec3(55.,52.,64.) * soft + vec3(27.,21.,27.) * pool + vec3(23.,2.,7.)*exp(-3.2*dot(screen-vec2(-.45,.23),screen-vec2(-.45,.23)))',
  grid: `ground+=vec3(.097,.091,.11)*grid*horizon;
      vec2 c=studioFloor-vec2(0.,5.);
      float distanceToCenter=length(c);
      float thread=max(.007,.75*fwidth(distanceToCenter));
      float angle=atan(c.y,c.x);
      float glyph=abs(cos(angle*48.));
      float border=min(abs(distanceToCenter-5.48),abs(distanceToCenter-5.24));
      float orbit=1.-smoothstep(.003,thread+.009,border);
      float ticks=(1.-smoothstep(.036,.05,abs(distanceToCenter-5.36)))*smoothstep(.982,.998,glyph);
      float compass=abs(cos(angle*4.));
      float shine=(.35+compass*.3)*(.65+.35*cos(angle*16.));
      float needle=abs(distanceToCenter-5.36)*2.5+sqrt(abs(1.-compass))*2.3;
      ground+=vec3(.40,.26,.22)*horizon*((ticks+orbit)*shine+.48*(1.-smoothstep(.31,.36,needle)));
      float nearEdge=30.-max(abs(studioFloor.x),abs(studioFloor.y));
      ground*=mix(1.,mix(.49,1.,smoothstep(-.5,.0,nearEdge)),horizon);
      ground+=vec3(.18,.022,.04)*(1.-smoothstep(.05,.8,abs(nearEdge-.35)))*horizon;
      ground+=vec3(.43,.12,.16)*(1.-smoothstep(.02,.075,abs(nearEdge-.35)))*horizon;`,
  span: 180,
  centre: 0,
  fogFar: 103,
  cameraFar: 130,
};
