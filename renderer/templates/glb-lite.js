// Reels Studio — leitor mínimo de GLB (sem dependências, sem rede).
// Suporta o que geradores imagem→3D (TRELLIS, Meshy, Tripo) entregam: malhas com textura de cor embutida.
// Devolve um THREE.Group com as malhas; textura PNG/JPG embutida vira baseColor.
import * as THREE from "./vendor/three.module.js";

const CT = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

export async function loadGLB(url) {
  const buf = await (await fetch(url)).arrayBuffer();
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x46546c67) throw new Error("não é um GLB");
  let off = 12, json = null, bin = null;
  while (off < buf.byteLength) {
    const len = dv.getUint32(off, true), type = dv.getUint32(off + 4, true);
    const chunk = buf.slice(off + 8, off + 8 + len);
    if (type === 0x4e4f534a) json = JSON.parse(new TextDecoder().decode(chunk));
    else if (type === 0x004e4942) bin = chunk;
    off += 8 + len;
  }
  const view = (i) => { const v = json.bufferViews[i]; return { buf: bin, off: v.byteOffset || 0, len: v.byteLength, stride: v.byteStride || 0 }; };
  const acc = (i) => {
    const a = json.accessors[i], v = view(a.bufferView), n = NC[a.type], T = CT[a.componentType];
    const base = v.off + (a.byteOffset || 0), esz = T.BYTES_PER_ELEMENT * n;
    if (!v.stride || v.stride === esz) return { arr: new T(v.buf.slice(base, base + a.count * esz)), n, a };
    const out = new T(a.count * n), src = new DataView(v.buf);
    for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) {
      const o = base + k * v.stride + c * T.BYTES_PER_ELEMENT;
      out[k * n + c] = T === Float32Array ? src.getFloat32(o, true) : T === Uint16Array ? src.getUint16(o, true) : T === Uint32Array ? src.getUint32(o, true) : src.getUint8(o);
    }
    return { arr: out, n, a };
  };
  // texturas
  const textures = [];
  for (const im of json.images || []) {
    const v = view(im.bufferView);
    const blob = new Blob([v.buf.slice(v.off, v.off + v.len)], { type: im.mimeType || "image/png" });
    const bmp = await createImageBitmap(blob, { imageOrientation: "none" });
    const t = new THREE.Texture(bmp);
    t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.needsUpdate = true; textures.push(t);
  }
  const mats = (json.materials || []).map((m) => {
    const p = m.pbrMetallicRoughness || {};
    const tex = p.baseColorTexture ? textures[json.textures[p.baseColorTexture.index].source] : null;
    return new THREE.MeshStandardMaterial({ map: tex, color: 0xffffff, roughness: 0.78, metalness: 0.0, side: m.doubleSided ? THREE.DoubleSide : THREE.FrontSide });
  });
  const root = new THREE.Group();
  const build = (ni, parent) => {
    const nd = json.nodes[ni], o = new THREE.Group(); o.name = nd.name || "";
    if (nd.matrix) o.applyMatrix4(new THREE.Matrix4().fromArray(nd.matrix));
    if (nd.translation) o.position.fromArray(nd.translation);
    if (nd.rotation) o.quaternion.fromArray(nd.rotation);
    if (nd.scale) o.scale.fromArray(nd.scale);
    if (nd.mesh !== undefined) for (const p of json.meshes[nd.mesh].primitives) {
      const g = new THREE.BufferGeometry(), at = p.attributes;
      const P = acc(at.POSITION); g.setAttribute("position", new THREE.BufferAttribute(P.arr, 3));
      if (at.NORMAL !== undefined) g.setAttribute("normal", new THREE.BufferAttribute(acc(at.NORMAL).arr, 3));
      if (at.TEXCOORD_0 !== undefined) { const U = acc(at.TEXCOORD_0); g.setAttribute("uv", new THREE.BufferAttribute(U.arr instanceof Float32Array ? U.arr : Float32Array.from(U.arr), 2)); }
      if (p.indices !== undefined) { const I = acc(p.indices); g.setIndex(new THREE.BufferAttribute(I.arr instanceof Uint16Array || I.arr instanceof Uint32Array ? I.arr : Uint32Array.from(I.arr), 1)); }
      if (at.NORMAL === undefined) g.computeVertexNormals();
      o.add(new THREE.Mesh(g, mats[p.material] || new THREE.MeshStandardMaterial({ color: 0xcccccc })));
    }
    for (const c of nd.children || []) build(c, o);
    parent.add(o);
  };
  for (const n of json.scenes[json.scene || 0].nodes) build(n, root);
  return root;
}
