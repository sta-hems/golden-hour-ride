# Golden Hour Ride

An indoor cycling ride that runs in the browser (Three.js, one `index.html`), with real roads in Germany built from the states' 1 m terrain survey and OpenStreetMap.

This is a fork of [jamiemarsland/golden-hour-ride](https://github.com/jamiemarsland/golden-hour-ride) by Jamie Marsland, the original proof of concept with the invented valley, the Leckhampton loop and the Bluetooth trainer. This fork adds German courses and a route planner in the browser, towns and villages from OpenStreetMap, seasons, traffic, radio and news boards, and is set up to be ridden on a Daum ergobike through [ergoFACE](https://github.com/sta-hems/daumUSB2BLE), which offers the bike to the browser as a Bluetooth trainer (FTMS).

## What's in it

- A choice of courses from the Course menu: an invented mountain valley, a real 11.9 km Leckhampton loop built from Environment Agency lidar, dressed as the 19th-century hill (sheep, hay stooks, quarry smoke), and real roads in Germany built from the states' 1 m terrain survey (see below).
- Four looks: Golden, Overcast, Rain and Mist. Point at the **Weather** button to choose (a click goes to the next), keys 1–4, or by voice.
- Four seasons from the **Season** button (point at it to choose, a click goes to the next), or by voice (“spring”, “Herbst”, …): spring green with trees in blossom, summer, autumn colours with the leaves thinning, and winter with snow on the ground and bare trees. The choice is kept in the browser; `?season=winter` sets it for one visit. In winter snow falls too: a few flakes in sunshine, more under cloud, and the rain comes down as snow.
- Houses from OpenStreetMap up to 700 m either side of the road; larger buildings, L-shapes and blocks round a courtyard are cut into several boxes. The **Houses** button chooses between all houses (the default on German courses), only those further than 150 m from the road, where the simple shapes look best (the default on English ones), and none. The choice is kept in the browser.
- On German courses the houses follow the place: in a city or town, town houses of three to five storeys in brick or coloured plaster, with shops on the ground floor along the main streets; in a village, houses of two or three storeys under steep roofs of red tile, some half-timbered, many with shutters; barns and garages in boards with a gate, churches with a tower and spire. The front faces the nearest road and has the door; the sides have fewer windows; chimneys on the roofs. Windows light up in the evening (a few in the golden hour, most under the stars). What OpenStreetMap says a building is (flats, shop, barn, church, farmhouse) and how many storeys it has comes first; the size of the place, from the map, decides the rest.
- A small map of the course in the top left corner, with the towns and villages, the cars, and the height profile; click it for a bigger one.
- Skip forward and back 250 m with the arrow keys.
- Towns and villages: where the houses begin, the yellow place-name sign; where they end, the same sign struck through in red. Street lamps stand along the road through the place and come on as the light goes (a little in the rain and mist, fully under the stars). German courses only; the name is the nearest town or village on the map.
- A front light on the bike: the **Light** button, the L key, or say “light on” / “Licht an”. Barely there by day, as a real one is.
- Cadence (rpm) at the bottom, from the trainer: from its FTMS Indoor Bike Data (as ergoFACE sends it for the Daum), or from the crank revolutions in its power data.
- Without Web Bluetooth (Safari on an iPad) the **Connect trainer (WLAN)** button takes power and cadence from ergoFACE over its web connection and sends it the gradient the same way (`?trainer=wlan` uses this in Chrome too). A Bluetooth app on the trainer comes first: the ride then stays on power only. To ride from an iPad, run the ride's server beside ergoFACE on the Pi, open to the network: `python3 serve.py 8791 0.0.0.0`, and open `http://<pi>:8791/`; the ride then looks for ergoFACE on the same machine.
- On a tablet (or with `?lite=1`, kept in the browser; `?lite=0` turns it off) the ride draws lighter: one pixel per screen point, no multisampling, a smaller sun shadow drawn every other frame, bloom and light shafts on a smaller picture, and a smaller, sparser meadow. On an iPad this is about 20–30 frames a second.
- `?fps=1` (or the F key) shows frames a second, the time a frame takes and the scripts' share, draw calls, triangles and the picture's size; `?fps=0` hides it again. `?bench=1` switches shadows, meadow, roadside grass, trees, the after-effects and half the resolution off in turn, a few seconds each, and shows a table of what each costs. For testing: `?shadows=0`, `?res=0.75` (pixels per point), `?res=auto` (coarser while slow).
- The Daum's gear at the bottom, with − and + to shift it, Page Up / Page Down, or say “hochschalten” / “runterschalten”. This talks to ergoFACE's own web connection, at `daumbikepi:3000` unless you open the ride with `?ergoface=host:port` (kept in the browser; `?ergoface=off` leaves it alone). In SIM mode ergoFACE sets the brake from the gradient and the Daum's speed, which is cadence times the gear, so a higher gear is harder as on the road.
- Every ride on a real course is recorded, a point a second with height, power and cadence. The **FIT** button beside a ride in the **Log** saves it as a FIT activity (a virtual ride) for Garmin Connect (Import data), Strava and the like, with power, cadence, speed, distance and height; **GPX** saves a GPX file, from which Garmin Connect leaves out the power. The last 12 rides' tracks are kept in the browser; a skip with the arrow keys starts a new track segment.
- Hide everything on screen for a clean view: the Hide info button, the H key, or say "hide". Press H, click, or say "show" to bring it back.
- Power from a slider, or from a Bluetooth trainer (Chrome or Edge). If the trainer supports resistance control (FTMS), the ride also sends it the road gradient, so climbs feel harder; the button shows "Trainer: power and gradient" or "Trainer: power only". By default you feel the real road, climbs and descents alike (Hills 100 %); the − and + buttons beside the trainer button turn that down in steps of 10 % to make the whole ride easier, down to flat, and the choice is kept in the browser (`?hills=` sets it for one visit). The speed is worked out from the same gradient you feel. With voice on, say "easier" or "harder" to move it by 20 %, "flat" for off, or "full" for all of it. The last trainer is remembered: the button reads "Reconnect trainer" and rejoins it without the browser's device list where Chrome allows that, and a dropped connection is retried automatically.
- The speed comes from your power with realistic values: rider and bike 92 kg (as in ergoFACE), a gravel bike's rolling resistance (0.007) and drag (CdA 0.40 m², fairly upright), 97 % through the drivetrain. The rider slows down for tight bends and feathers the brakes above 72 km/h. The trainer gets the same values. On flat ground 200 W is about 30 km/h. The ride starts standing still and moves once you pedal (or press ↑ without a trainer).

## Courses from German survey data

Every German state publishes its 1 m terrain survey (DGM1) as open data, and [hoehendaten.de](https://hoehendaten.de) serves all of it through one API. `tools/build_course_de.py` turns a route into a course from it:

```bash
python3 tools/build_course_de.py tools/courses/idstein.json
```

A course file (see `tools/courses/idstein.json`) gives an `id`, a `name`, and the route: `waypoints` (latitude, longitude) routed along the roads by OpenStreetMap, or `"gpx": "my-ride.gpx"` for a track of your own. The script downloads the 1 km terrain tiles it needs (cached in `tools/.cache`, about 20 tiles a minute), takes buildings, woods and hedges from OpenStreetMap, writes `assets/<id>.js` and `assets/<id>_osm.js`, and adds the course to `assets/courses.js`, which feeds the course menu in the ride. `--tile file.tif` uses a DGM1 GeoTIFF you already have instead of downloading that tile.

What the script does with the map:

- **Bridges.** The terrain model has no bridges, so where OpenStreetMap marks the route as a bridge the road runs straight from one end to the other and the ride builds a deck with a kerb, a rail and piers; the valley underneath keeps its shape.
- **Junctions.** The first stretch (up to 150 m) of every road that meets the route is laid too, settling from the route's height onto the ground, so junctions look like junctions.
- **Side of the road.** `"drive": "right"` (the default) keeps the rider to the right, as in Germany; Leckhampton keeps left.
- **Doubling back.** If the router sends the route out and back along the same road, the script warns: move a waypoint onto the road you want to ride.

The first German course is a 5.2 km loop just west of Idstein in the Taunus: the L 3274 to the K 707, south on the K 708, back north on the B 275 over the bridge, starting on the Hessen test tile near Oberauroff. Heights: Geobasisdaten © Hessische Verwaltung für Bodenmanagement und Geoinformation, dl-de/by-2-0.

## Plan your own route

Press **Routes** in the ride, type a start and one or more places to ride by (towns, villages, addresses, or “lat, lon”), tick *back to the start* for a round trip, and press **Build the course**. The page finds the places (OpenStreetMap Nominatim), routes along the roads (OSRM), fetches the terrain tiles from hoehendaten.de, takes bridges, side roads, buildings and woods from OpenStreetMap, and keeps the finished course in the browser (IndexedDB), with the terrain tiles, so routes nearby build faster. You can set off within about half a minute: the course is first built from the open Terrarium terrain tiles, and a background worker then builds it again from the 1 m survey (a tile every 3 seconds, as the service allows) while you ride. When that is done, *Switch now* reloads the course at the spot you have reached, in the same ride; otherwise the next ride uses it. **Load a GPX file…** builds a course along a track you have (from Garmin Connect, Komoot, Strava or a bike computer) exactly as it goes, without routing; a track that ends where it started is ridden as a round trip. Mark favourites with ★: they come first in the course menu. Germany only, as the terrain is the German state surveys. The code is in `js/` (`builder.js` does what `tools/build_course_de.py` does, in the browser).

## Radio, news boards and traffic

- **Radio**: BBC Radio 1, 2 and 3, hr1, hr2, hr3, SWR1 (Rheinland-Pfalz), SWR2 and SWR3. Click the button to switch the radio on or off (it picks up the last station); point at it for the station list. Or say the station's name, “radio off”, “louder”, “quieter”.
- **News**: boards beside the road every 1 to 1.5 km with the latest headlines from tagesschau.de and hessenschau.de (BBC News on British courses). The News button turns them off.
- **Traffic**: a few cars, about one for every 1.5 km, both ways (real models if you add them, see below), with the soft hum of an electric car and the hiss of their tyres. They slow for bends (braking before them, not in them). A car coming up behind waits well back until the other lane is clear for 320 m and no tight bend is coming, then passes with more than 2 m to spare and pulls in again 20 m ahead. The Traffic button turns them off; point at it for a slider that sets how busy the road is, from one car every 7 km to three per km (kept in the browser).
- **Sound**: point at it for a mixer for everything you hear (wind and tyres, rain, traffic, radio); a click turns all sound off and on. While the radio plays, wind and tyres drop back on their own; untick that in the mixer, or turn them right down.
- **Voice** listens in German on German courses and in English on British ones; both sets of words work (“Regen”, “Nebel”, “Sonne”, “weiter”, “zurück”, “leichter”, “schwerer”, …).

## Real car models (optional)

Out of the box the traffic uses simple cars built in code (hatchback, saloon, estate). It can drive real glTF models instead, which look far better; they aren't in the repository, as they are large (about 12 MB each) and come under their authors' own licences.

1. On [Sketchfab](https://sketchfab.com), find cars marked *Downloadable*, licensed **CC Attribution** or **CC0** (not *NonCommercial*), with at most about 50,000 triangles. The series by [Daniel Zhabotinsky](https://sketchfab.com/DanielZhabotinsky) works well together: *Milano '95*, *Kiri '86*, *Sigil '07*, *Fairheaven SW '84*, *Shvan '92* (CC BY 4.0, made-up makes).
2. Download each as **glTF** and unzip it into its own folder in `assets/cars/`, e.g. `assets/cars/milano_95_-_low_poly_model/scene.gltf` (with `scene.bin`, `textures/` and `license.txt`).
3. List them in [`assets/cars/cars.json`](assets/cars/cars.json): the file, title, author, licence and source (all in each `license.txt`), `rotate` (degrees) if the model faces the wrong way, and `length` in metres only if the model isn't built to scale. `cars.json` already lists eleven of his: the five above and *Bokaroo '67*, *Lasley '67*, *LCT 3000 '95*, *LCT 3000 '07*, *Lightbody Lifted '85*, *Tiara GT '83 Tuned*.

The ride keeps each model at its own size (or the given length), turns it lengthways and nose first, sets it on the road, and credits it at the bottom of the screen, as CC BY asks. Models listed but not downloaded are skipped; with none, the built-in cars drive. `tools/car-preview.html` shows the models side by side (`?view=front`, `?view=side`; `?built` for the built-in ones), with an arrow where the nose should point.

## Run it locally

```bash
python3 serve.py
```

`serve.py` serves the page like `python3 -m http.server`, and also passes on the requests a web page may not make itself (hessenschau.de's news feed, BBC News, a busy map server). Without it the ride works, only those extras go missing.

Then open http://localhost:8791/.

## Layout

- `index.html` – the whole ride.
- `assets/` – textures and course data. `textures.js` is an embedded copy of the textures, used only when the page is opened straight from disk.
- `js/` – the route planner and course builder, traffic, sound, radio, the small map and the menus.
- `tools/` – scripts that build course data ahead of time: the Leckhampton course, and German courses (`build_course_de.py`); `car-preview.html` for the car models.
- `serve.py` – the local server.
- `deploy.sh` – from the original project, publishes it to Spacefast; not used by this fork.

## Credits

The ride shows the sources of the course you are riding behind the small ⓘ note at the bottom right.

- Original ride: [Golden Hour Ride](https://github.com/jamiemarsland/golden-hour-ride) by Jamie Marsland, MIT.
- 3D engine: [Three.js](https://threejs.org) (MIT), loaded from jsDelivr.
- Textures: [Poly Haven](https://polyhaven.com) (CC0).
- Terrain, England: Environment Agency LiDAR Composite DTM, Open Government Licence v3.0.
- Terrain, Germany: the states' digital terrain models (DGM1) through [hoehendaten.de](https://hoehendaten.de). Each state's own credit and licence come with its tiles and are shown in the ride, for example *Geobasisdaten © Hessische Verwaltung für Bodenmanagement und Geoinformation, dl-de/by-2-0*; most states publish under the [Datenlizenz Deutschland](https://www.govdata.de/lizenzen) (by-2.0 or zero-2.0).
- Quick terrain while a route is being built: [Terrain Tiles on AWS Open Data](https://registry.opendata.aws/terrain-tiles/) (Mapzen/Tilezen; SRTM, national surveys and other sources).
- Roads, bridges, buildings, woods, trees, hedges and place names: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, ODbL, fetched through the public Overpass servers.
- Place search: [Nominatim](https://nominatim.openstreetmap.org) (OpenStreetMap). Routing: [OSRM](https://project-osrm.org) on routing.openstreetmap.de (FOSSGIS).
- News boards: headlines and links from [tagesschau.de](https://www.tagesschau.de), [hessenschau.de](https://www.hessenschau.de) and [BBC News](https://www.bbc.co.uk/news), fetched live; nothing of theirs is kept in the repository.
- Radio: the live streams of BBC Radio 1–3, hr1–hr3, SWR1, SWR2 and SWR3, played as their stations offer them; not part of the repository.
- Car models (optional, not in the repository): each model's author and licence (CC BY or CC0, from Sketchfab) are listed in `assets/cars/cars.json` and credited on screen while it drives.

## Licence

The code is released under the MIT licence: see `LICENSE`. It keeps the copyright of the original project (Jamie Marsland) and adds that of the changes in this fork. Use it, change it, build your own ride.

The MIT licence covers the code only. The data stays under the terms of its sources above:

- `assets/leckhampton.js` and `assets/leckhampton_osm.js`: the Open Government Licence v3.0 for the terrain and the ODbL for the OpenStreetMap data.
- `assets/idstein.js` and `assets/idstein_osm.js`: dl-de/by-2-0 for the Hessen terrain (Geobasisdaten © HVBG) and the ODbL for the OpenStreetMap data.
- Courses you build yourself, with the route planner or `tools/build_course_de.py`: the same, for the states their terrain comes from.
- The textures are CC0; the optional car models keep their authors' licences.

If you share or adapt the data, keep those credits.
