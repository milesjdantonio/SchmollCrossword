// The Atlas's map: where every world is, and the painted map itself (drawn by atlas-paint.js, in a worker so it never
// stalls the page; where a worker can't draw, in the page). The Notebook's ruled lowlands are in the south-west, the
// Garden's fields, Acorn Woods (the Great Hollow deep in it), Candy Hills on the east coast, Coral Reef on the shore
// (Atlantis under the water off it), Snow Day's peaks in the north-east, Rainy City on the river, the Sky Kingdom over
// the central mountains, the Desert in the west (the Sunken Dunes deeper in), the Carnival, the Arcade, the Library and
// the Factory along the north, Volcano Island in the northern sea (the Lava Cave in it), and at the very top the edge
// of the world, where the sea meets the stars and Deep Space (and the Celestial Rift) hang.
//   AtlasMap.W, AtlasMap.H       the map's size in units (the Atlas's plane)
//   AtlasMap.SPOT[world]         where a world is, [x, y]
//   AtlasMap.texture(regions)    the painted map, or null while it's being painted (regions: [{ world, ground, hill }])
//   AtlasMap.onReady(fn)         called once the painted map is there
export const AtlasMap = (() => {
    const W = 2700, H = 2800;
    const SPOT = {
        paper: [430, 2470], garden: [990, 2520], squirrel: [1560, 2420], candy: [2150, 2290], ocean: [2370, 1880],
        snow: [2140, 1330], rain: [1640, 1620], sky: [1160, 1190], desert: [580, 1740], carnival: [430, 1170],
        arcade: [770, 770], overdrive: [770, 770], library: [1260, 580], robot: [1790, 780], volcano: [2270, 520], space: [1460, 282],
        hollow: [1900, 2610], atlantis: [2520, 2150], dunes: [250, 2060], cave: [2460, 400], rift: [800, 290]
    };
    // (the map is painted for the worlds on it: `shown` is the picture's list of worlds, `wanted` the latest asked for.
    // When the list changes, the old picture stays up while the new one is painted)
    let picture = null, painting = false, shown = "", wanted = "", latest = null;
    const waiting = [];
    function done(p, key: string) {
        picture = p; shown = key; painting = false;
        if (wanted !== shown) return start();
        waiting.splice(0).forEach(fn => { try { fn(); } catch (err) { console.error(err); } });
    }
    function inPage(regions, key: string) { try { done(AtlasPaint.paint({ W, H, SPOT, regions, scale: 1 }), key); } catch (err) { console.error("atlas map", err); painting = false; wanted = shown; } }
    function start() {
        if (painting || wanted === shown) return;
        const regions = latest, key = wanted;
        painting = true;
        if (typeof Worker !== "function" || typeof OffscreenCanvas !== "function") return inPage(regions, key);
        try {
            const w = new Worker("js/atlas-paint.js");
            let sheet: any = null, got = 0;
            w.onmessage = (e: any) => {
                const d = e.data;
                if (d && d.error) { w.terminate(); console.error("atlas map", d.error); return inPage(regions, key); }
                if (!(d && d.bitmap)) { w.terminate(); return done(d, key); }          // (a whole picture at once)
                if (!sheet) sheet = Object.assign(document.createElement("canvas"), { width: d.width, height: d.height });
                sheet.getContext("2d").drawImage(d.bitmap, 0, d.y);
                d.bitmap.close();
                if (++got === d.n) {
                    done(sheet, key);
                    // (ending the worker frees its big canvases, which takes a moment: it waits for an idle one)
                    ((window as any).requestIdleCallback || ((f: () => void) => setTimeout(f, 1000)))(() => w.terminate(), { timeout: 8000 });
                }
            };
            w.onerror = () => { w.terminate(); inPage(regions, key); };
            w.postMessage({ W, H, SPOT, regions, scale: 1 });
        } catch (err) { inPage(regions, key); }
    }
    return {
        W, H, SPOT,
        texture(regions) {
            const list = typeof regions === "function" ? regions() : regions, key = list.map(r => r.world).join();
            if (key !== wanted) { wanted = key; latest = list; start(); }
            return picture;
        },
        ready: () => !!picture && wanted === shown,
        onReady(fn) { if (picture && wanted === shown) fn(); else waiting.push(fn); }
    };
})();
