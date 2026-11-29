import * as THREE from 'three';

export function finishStandbyButton(model) {
  const parts = {};
  model.traverse(object => {
    if (!object.isMesh) return;
    for (const part of ['bezel', 'annulus', 'cap']) {
      if ([object.name, object.parent?.name].some(name => name?.replaceAll('_', ' ') === 'Front standby button ' + part)) parts[part] = object;
    }
  });
  if (!parts.cap) return null;
  model.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(parts.cap);
  const artwork = document.createElement('canvas');
  artwork.width = artwork.height = 128;
  const context = artwork.getContext('2d');
  context.strokeStyle = '#242a2d';
  context.lineWidth = 9;
  context.lineCap = 'round';
  context.beginPath();
  context.arc(64, 69, 29, -Math.PI / 2 + .62, Math.PI * 1.5 - .62);
  context.stroke();
  context.beginPath();
  context.moveTo(64, 23);
  context.lineTo(64, 61);
  context.stroke();
  const texture = new THREE.CanvasTexture(artwork);
  texture.colorSpace = THREE.SRGBColorSpace;
  const width = (bounds.max.x - bounds.min.x) * .88;
  const symbol = new THREE.Mesh(new THREE.PlaneGeometry(width, width), new THREE.MeshStandardMaterial({
    name: 'Standby power symbol', map: texture, transparent: true, alphaTest: .03,
    depthWrite: false, roughness: .48, metalness: .05, emissive: 0x000000,
  }));
  symbol.name = 'Front standby button power symbol';
  symbol.position.set((bounds.min.x + bounds.max.x) / 2, (bounds.min.y + bounds.max.y) / 2, bounds.max.z + .0008);
  model.worldToLocal(symbol.position);
  model.add(symbol);
  return { ...parts, symbol, dispose() { symbol.removeFromParent(); symbol.geometry.dispose(); symbol.material.dispose(); texture.dispose(); } };
}
