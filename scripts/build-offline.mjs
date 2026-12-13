import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, relative } from "node:path";
import { createHash } from "node:crypto";
async function walk(directory) {
  const result = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) result.push(...(await walk(path)));
    else result.push(path);
  }
  return result;
}
const files = (await walk("dist")).filter(
  (path) =>
    !["_headers", "sw.js", "offline-assets.json"].includes(
      path.split("/").pop(),
    ),
);
const hash = createHash("sha256");
const assets = [];
for (const file of files.sort()) {
  hash.update(await readFile(file));
  const path = "/" + relative("dist", file).replaceAll("\\", "/");
  assets.push(path.endsWith("/index.html") ? path.slice(0, -10) : path);
}
const version = hash.digest("hex").slice(0, 16);
await writeFile(
  "dist/offline-assets.json",
  JSON.stringify({ version, assets }),
);
const source = `const CACHE='lubo-${version}';
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(['/','/privacy/','/about/','/icon.svg'])));});
self.addEventListener('activate',event=>{event.waitUntil((async()=>{for(const name of await caches.keys()){if(name.startsWith('lubo-')&&name!==CACHE)await caches.delete(name);}await self.clients.claim();})());});
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;
 event.respondWith(caches.open(CACHE).then(async cache=>{
  const cached=await cache.match(event.request);
  if(event.request.mode==='navigate'){try{const response=await fetch(event.request);if(response.ok)await cache.put(event.request,response.clone());return response;}catch(error){if(cached)return cached;throw error;}}
  if(cached)return cached;
  const response=await fetch(event.request);
  if(response.ok&&response.type==='basic')await cache.put(event.request,response.clone());
  return response;
 }));
});
self.addEventListener('message',event=>{
 if(event.data?.type!=='prepare')return;
 event.waitUntil((async()=>{
  try{
   const manifest=await fetch('/offline-assets.json',{cache:'reload'}).then(r=>r.json());
   if(manifest.version!=='${version}')throw new Error('Version changed');
   const cache=await caches.open(CACHE);
   for(const path of manifest.assets){const response=await fetch(path);if(!response.ok)throw new Error('Asset unavailable');await cache.put(path,response);}
   event.ports[0]?.postMessage({message:'Ready offline. Pages and processing engines are saved on this device. Browser storage eviction can remove them.'});
  }catch{event.ports[0]?.postMessage({message:'Could not prepare every tool. Reconnect and retry. Keep the site open until preparation finishes.'});}
 })());
});`;
await writeFile("dist/sw.js", source);
console.log(`Offline manifest generated for ${assets.length} assets.`);
