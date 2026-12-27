# The festival, made in Blender

Everybody at the festival, every move they make and the stage they do it on. Made with Blender 5.3, from scratch, without motion capture. One thing is downloaded: the bare body under the two finest figures (see below). The people are toys. Fourteen of them are in the style of an artist, for when a song of theirs plays: the clothes, the hair and a drawn face, not a portrait. The lettering and the ink on them are our own, not anybody's real tattoos or logos, and none of them is in the 18+ scenes.

- `festival-people.blend`: the performer, two dancers, six people from the crowd, and every move they know. Open it and press play. Eighteen of the moves are signatures: each song on an album gets one no other song on it has (`apps/web/src/show/steps.ts` hands them out). Seven are ways to jump off the stage (`apps/web/src/festival/jumps.ts` says where each one lands).
- `festival-stage.blend`: the Ribcage, the stage.
- `festival-summit.blend`: the Summit, the mountain stage Astroworld songs get.
- `festival-booth.blend`: the DJ's desk. Strong enough to stand on, because somebody does.
- `festival-city.blend`: the blocks of flats round the giant, in pieces, so that he can break them, and the water tank he throws over everybody.
- `festival-tree.blend`: the tree that grows through the stage at the end of the *Rodeo* story, from nothing to flowers.
- `festival-props.blend`: everything in the chaos bag that isn't a person: the duck, the saucer and who is driving it, the moon, the whale, lanterns, bottles, beach balls, stars for sore heads and a wet floor sign (`props.py`).
- `textures/` and `stars.py`: the figures. `apps/web/src/show/figures.ts` says who gets which one, with their colours, weather and moves.
- `toy.py`, `toybox.py` and `textures/toys.py`: the two finest figures, the performer on *Rodeo* and the giant over the stage. Glossy, jointed toys with draped leather, studs, plaits and ink of our own. Each is about 75,000 triangles and three pictures (colour, bumps, gloss) baked from a mesh of over a million.

The moves called `g.` belong to the giant in the sky, and `a.swing`, `a.duck`, `a.hit`, `a.shove`, `a.trance` and `a.slump` to whoever is fighting him. Blows land on the second beat of four. `apps/web/src/show/duel.ts` is the running order. On *Rodeo* both of them hold each pose for a sixth of a beat, like models in a film made one picture at a time.

## Changing something

Change a move, a body or the rig in `festival-people.blend`, save it, then send it to the app:

```
blender -b --factory-startup -P build.py -- export
```

That writes `apps/web/src/festival/assets/people.pack`. Moves run at 12 frames to a beat with the kick on frame 0, 12, 24 and so on, and the last frame must match the first. The app plays them at the song's own speed.

## Building it all again from the code

This replaces both .blend files, so anything changed by hand in them is lost.

```
blender -b --factory-startup -P build.py -- person artist    # and dancer, dancer2, fan1 to fan6
blender -b --factory-startup -P build.py -- cast             # everyone and every move
blender -b --factory-startup -P build.py -- stage
blender -b --factory-startup -P build.py -- summit
blender -b --factory-startup -P build.py -- desk
blender -b --factory-startup -P build.py -- tree
blender -b --factory-startup -P build.py -- city
blender -b --factory-startup -P build.py -- hand
blender -b --factory-startup -P build.py -- props
blender -b --factory-startup -P build.py -- moves b.onetwo   # only these moves, everything else stays as it is
blender -b --factory-startup -P build.py -- stars            # or name one: stars rodeo
```

`rig.py` is the skeleton, `moves.py` the moves, `people.py` the bodies and clothes, `stage.py` and `summit.py` the stages. To look at a move before sending it: `blender -b --factory-startup -P flick.py -- rodeo out.png a.swing a.duck` draws a strip of each, and `sheet.py` draws the figures. `apps/web/src/festival/people.test.ts` checks the results: loops join up, feet don't slide, jumps land on the beat, the mic is at the mouth.

### The two finest figures

They start from a bare body in [Human Base Meshes](https://www.blender.org/download/demo-files/) by Blender Studio and the community, which is public domain (CC0). It isn't kept here. Download `human-base-meshes-bundle-v1.4.1.zip` from `download.blender.org/demo/asset-bundles/human-base-meshes/`, unpack it, and say where the .blend is:

```
python textures/toys.py                                      # the paint and the ink
set FESTI_BODY=C:\somewhere\human_base_meshes_bundle.blend
blender -b --factory-startup -P build.py -- toy rodeo mind   # about ten minutes each, on a graphics card
```

The faces and the ink are ours. They are toys in the style of a show, not portraits.

`a.whip`, `a.knees`, `a.throw`, `a.rock`, `a.rocket` and `a.plant` were animated by watching a film of an arena show and counting beats: a knee to the chest on every one, the free arm flung at the back row, and the head going from side to side once a beat with a nod at each end.

The dancers are six women in armour and helmets. Their own steps start with `v.` and are counted in eights: every shape is finished on its beat, so all six can land it together. `apps/web/src/festival/routine.ts` decides when they dance as one, one pair after another, or each pair its own. The left three are the right three in a mirror.

`c.surf`, `c.surfup`, `c.belly` and `c.roll` are for whoever is being carried over the crowd (`apps/web/src/festival/surfers.ts`). `g.hurl` is the giant with the tank: he lets go on beat 4, and `apps/web/src/festival/hurl.ts` takes it from there.
