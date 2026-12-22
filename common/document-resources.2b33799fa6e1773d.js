// The document owns the descriptor. The index knows only the public route.
const marker = /<meta name="portfolio-resources" content="([^"]+)">/;
const utf8 = new TextDecoder();
const origin = new URL(import.meta.url).origin;
function sameSite(value) {
  const u = new URL(value, import.meta.url);
  if (u.origin !== origin || !/^https?:$/.test(u.protocol) || u.username || u.password)
    throw Error('Invalid portfolio origin');
  return u;
}

async function discover(signal) {
  if (typeof document === 'undefined')
    return new URL(location.href).searchParams.get('resources');
  const own = document.querySelector('meta[name="portfolio-resources"]');
  if (own) return own.content;
  const route = document.querySelector('meta[name="portfolio-prime"]')?.content;
  if (!route) throw Error('No document selected');
  const response = await fetch(sameSite(route), {
    signal, cache:'no-store', redirect:'error', headers:{Range:'bytes=0-4095'}
  });
  if (!response.ok || !response.body) throw Error('Document discovery failed');
  const reader = response.body.getReader(), decoder = new TextDecoder();
  let head = '';
  try {
    while (head.length < 4096) {
      const chunk = await reader.read();
      if (chunk.done) break;
      head += decoder.decode(chunk.value.subarray(0,4096-head.length),{stream:true});
      const match = head.match(marker);
      if (match) return match[1];
    }
  } finally { void reader.cancel().catch(()=>{}); }
  throw Error('Missing resource pointer');
}
async function load(signal, retry) {
  const token = await discover(signal);
  const [id,path,digest] = (token || '').split('|');
  if (!/^[a-z]+$/.test(id) || !/^[a-f0-9]{64}$/.test(digest) ||
      !path.endsWith('/resources.' + digest.slice(0,16) + '.json')) throw Error('Bad resource pointer');
  const url = sameSite(path);
  const response = await fetch(url,{signal,redirect:'error',cache:retry?'reload':'default'});
  if (!response.ok) throw Error('Missing resource list');
  const data = await response.arrayBuffer();
  const actual = globalThis.crypto?.subtle
    ? Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)), b=>b.toString(16).padStart(2,'0')).join('')
    : await (await import('/common/byte-sha.26ea5f3187de65df.js')).sha256(new Uint8Array(data));
  if (actual !== digest) throw Error('Resource list changed');
  const dataSet = JSON.parse(utf8.decode(data));
  if (dataSet.schema !== 1 || dataSet.document !== id) throw Error('Wrong document');
  const folder = new URL('.',url).href, media = new URL('/common/media/',url).href;
  const files = {}, paths = {}, members = {};
  for (const [key,{url:relative,spec,integrated}] of Object.entries(dataSet.assets)) {
    const location = sameSite(relative).href;
    if (!(location.startsWith(folder) || location.startsWith(media)) ||
        !Number.isSafeInteger(spec[0]) || spec[0]<0 || !/^[a-f0-9]{64}$/.test(spec[1]))
      throw Error('Invalid member: '+key);
    paths[key] = relative;
    if (integrated) files[key] = spec;
    else members[relative] = spec;
  }
  for (const p of [dataSet.warm.orderModule,dataSet.warm.primerModule].filter(Boolean))
    if (!sameSite(p).href.startsWith(folder) || !/\.[a-f0-9]{16}\.js$/.test(p)) throw Error('Invalid warm module');
  return Object.freeze({id,token,digest,url,paths,files,members,warm:dataSet.warm});
}
async function registerDocument() {
  for(let retry=0;;retry++) {
    const controller = new AbortController();
    const timeout = setTimeout(()=>controller.abort(),12000);
    try { return await load(controller.signal,retry); }
    catch (e) {
      if (retry >= 2) throw e;
      await new Promise(resolve=>setTimeout(resolve,200*(retry+1)));
    } finally { clearTimeout(timeout); }
  }
}
export const registration = await registerDocument();
export function workerURL(path) {
  const url = sameSite(path);
  url.searchParams.set('resources',registration.token);
  return url;
}
export function assetPath(key) {
  const url = registration.paths[key];
  if(!url) throw Error('Unregistered asset '+key);
  return url;
}
