/** Pictures for the show, unpacked in the background: a big one takes long enough to unpack that the show would stand still. */
import * as THREE from "three";

/** The numbers in the file, untouched, the right way up: exactly what three's own loader hands to the card, only not on the show's time. */
const AS_IS: ImageBitmapOptions = { imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" };

export async function loadPicture(url: string): Promise<THREE.Texture> {
  try {
    const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`);
    const bitmap = await createImageBitmap(await r.blob(), AS_IS), t = new THREE.Texture(bitmap as unknown as HTMLImageElement);
    t.flipY = false; t.needsUpdate = true; t.onUpdate = () => bitmap.close(); // the card has its own copy now
    return t;
  } catch { return new THREE.TextureLoader().loadAsync(url); } // a browser or a picture that can't: the old way
}
