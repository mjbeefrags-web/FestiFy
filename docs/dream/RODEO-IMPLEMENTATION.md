# Rodeo implementation review

## Baseline

The existing work includes sixteen world definitions, a shared Three.js renderer,
per-track cues, Blender sources and packed meshes, a Dreams entry page, and
playback integration. The Festival remains a separate destination.

Track seven is called Nightcrawler in the existing implementation. The supplied
brief calls it Night Call. Apple Music lists Nightcrawler on the album, which
matches the existing world mapping. The source brief remains unchanged.

## Rendering and synchronization

Each world owns its geometry, materials, camera direction and timeline values.
The shared stage owns rendering and transition compositing. The player's
position is authoritative. Timeline interpolation and seeded placement make
seeking reproducible. Audio analysis can align nearby cues to drops and sections.
The existing player supplies beat and frequency features.

The sixteen world mappings live in `rodeo.ts` and `worlds/index.ts`.
The Antidote sequence now introduces the capsule, hillside flight and entrance
before the sealed nightshow. The existing window release and transition
remain in place. Cue times are provisional until reviewed against the
specific full-length recording.

## Assets and performance

Editable Blender sources and build scripts live in `art/dream`. Packed
runtime assets are loaded by world. Repeated objects use instanced geometry.
The renderer controls resolution and releases world resources when no longer
needed. Reduced motion and photosafety remain part of the shared renderer.
See [Three.js instancing](https://threejs.org/docs/pages/InstancedMesh.html)
and [Web Audio analysis](https://developer.mozilla.org/en-US/docs/Web/API/AnalyserNode).

## Remaining visual review

Automated tests cover timeline structure and playback logic. They cannot
establish shader correctness, artistic quality, actual beat alignment or
GPU performance. Review the running Antidote sequence and its transition
into Impossible on a WebGL 2 device. Review the remaining fifteen worlds
against full-length recordings before declaring the cinematic quality gates
complete.
