# The edit geometry fields: groups, uv, index (2026-12-09)

Before this, an edited shape saved `gm` - positions only - so the round trip kept the shape and lost
everything else on the geometry. Measured on a cube with all edges bevelled 0.15 seg2 and a grid uv
mapping, saved and loaded in the same page:

| | before save | after load, before this module |
|---|---|---|
| uv | present, 56 entries | gone |
| index | 324 entries | the model's own, same count by luck |
| groups | 6 | 0 |

## What the module does

`models-data/md-savegeo.js` registers three fields on the serializer registry (`window.sceneField`),
so each one lands under `items[i].ext` and only when it has something to save:

- `grp` - the geometry groups, `[start, count, materialIndex]` per mesh
- `uv` - the uv array per mesh, rounded to 1e-5
- `idx` - the index array per mesh

Load writes them back onto the meshes of the item, matched by position in the mesh list, and skips a
mesh whose arrays do not fit its position count. `gm` is neither read nor written, so old files and
old share links load as they did.

## Measured

Lab page, `test/harness/save_fields.js`: the same cube as above, `sceneData()` then `loadRoom()`.

| | before save | after load |
|---|---|---|
| uv hash / entries | -278730760 / 56 | -278730760 / 56 |
| index hash | -240877504 | -240877504 |
| groups | 6: 0/126/0, 126/126/1, 252/30/2, 282/30/3, 312/6/4, 318/6/5 | identical |

## What it costs the share link

`test/harness/car_link.js` builds the car (subdivide, extrude, subdivide, extrude, bevel, grid uv) and
packs the scene the way the share button does - JSON, gzip, base64url:

| scene | triangles | json | link with the fields | link without |
|---|---|---|---|---|
| cube, all edges bevelled | 108 | 8.8 KB | 2598 chars | 2364 chars |
| car | 472 | 32.6 KB | 7068 chars | 6514 chars |

So the fields add roughly 1-1.5 bytes per triangle to the link. A model of about 8,000 triangles would
reach the 120 KB line the share button is meant to respect; the button has to measure the packed size
it actually gets rather than assume a small scene.

## Still needed on the other side

`models-data/md-savegeo.js` has to be added to the module order in `tools/bundle-startup.js`
(`"md-savegeo"` after `"md-sv"`). Adding it here makes the local build refuse because the committed
bundle in this tree already carries a line its sources do not, which is the watchdog's to settle.
