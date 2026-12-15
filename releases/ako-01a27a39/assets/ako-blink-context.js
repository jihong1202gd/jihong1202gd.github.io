// Only a jump from the exercise selects a rule. Reading the document normally
// leaves the original examples, controls and playback clocks independent.
export function showBlinkContext(page, record) {
  if (page === 12) showInput(record);
  if (page === 13) {
    document.getElementById('slide-12')?.dispatchEvent(
      new CustomEvent('ako:blink-location', {detail: locationFor(record)})
    );
  }
}

function showInput(record) {
  const slide = document.getElementById('slide-11');
  if (!slide) return;
  const marked = slide.querySelectorAll('[data-blink-context]');
  for (const node of marked) {
    delete node.dataset.blinkContext;
    node.removeAttribute('aria-current');
  }
  const stage = slide.querySelector('[data-blink-activation]');
  if (!record) {
    if (marked.length) stage?.dispatchEvent(new CustomEvent('ako:blink-input'));
    return;
  }
  const {kind, airborne} = record;
  const rows = slide.querySelectorAll('.p3r3-info-row');
  function mark(node) {
    if (!node) return;
    node.dataset.blinkContext = kind;
    node.setAttribute('aria-current', 'true');
  }

  if (kind === 'dodge') {
    mark(rows[0]);
    if (airborne) mark(slide.querySelector('.p3r3-shared-rules > div:nth-child(4)'));
  } else {
    mark(rows[kind === 'cancel' || kind === 'refresh' ? 2 : 1]);
    if (kind === 'waiting' || kind === 'refresh') mark(slide.querySelector('.blink-wait-summary'));
    if (['success', 'expiry', 'cancel'].includes(kind)) {
      mark(slide.querySelector('[data-blink-result="' + kind + '"]'));
    }
  }
  // The built-in success demonstration specifically shows a projectile and rear arrival.
  const matchingExample = kind === 'success' && record.returnPath === 'rear'
    && record.scenario !== 'direct' && record.scenario !== 'lost';
  stage?.dispatchEvent(new CustomEvent('ako:blink-input', {detail: matchingExample ? 'success' : 'activation'}));
}

export function locationFor(record) {
  if (!record) return null;
  const {encounter, returnPath: path, scenario} = record;
  const from = encounter?.from;
  const owner = encounter?.attacker;
  const actual = Boolean(from && owner && path);
  // A player can walk across a range boundary after picking the scenario.
  const distance = actual ? Math.hypot(owner.x - from.x, owner.z - from.z) : null;
  const terrain = ['side', 'front', 'stay'].includes(scenario);
  let layout = 'near';
  if (!actual) {
    if (terrain) layout = 'terrain';
    else if (['mid', 'far', 'high'].includes(scenario)) layout = scenario;
  } else if (path === 'ground') layout = 'high';
  else if (distance > 40) layout = 'far';
  else if (terrain && (path === 'stay' || (path !== 'rear' && distance <= 20))) layout = 'terrain';
  else if (path === 'front') layout = 'mid';

  const route = actual ? path : scenario;
  let choice = layout;
  if (scenario === 'direct' || scenario === 'lost') choice = scenario;
  else if (layout === 'terrain' && (route === 'front' || route === 'stay')) choice = route;
  return {choice, layout, path: actual ? path : null, distance, altitude: actual ? owner.y : null,
    contactAt: actual ? record.contactAt : null};
}
