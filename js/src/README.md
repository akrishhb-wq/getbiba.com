# The 3D world

`world.js` is the 3D town behind the top of the homepage: night in the hero, dawn through "Sound familiar?", then the journey (street, data streams, chart, phone). The site loads the bundled `../world.min.js`. Rebuild it after editing:

```bash
mkdir -p /tmp/biba3d && cd /tmp/biba3d && npm init -y && npm install --save-exact three@0.187.0 esbuild@0.28.2
cp "<path to Biba Website>/js/src/build.mjs" /tmp/biba3d/
node /tmp/biba3d/build.mjs "<path to Biba Website>/js/src/world.js" "<path to Biba Website>/js/world.min.js"
```

The scroll wiring (which part of the page drives which moment) is in `../main.js`, in the "journey" block.
