# Assetto to GT4 Studio

Turns Assetto Corsa tracks and cars into mods for **GT4 Revisited** and **GT4 SpecII Revisited**, and keeps each one as a project you can come back to. It runs on your own computer. Nothing you open is uploaded.

> Early version. Tested mostly on Spa, Bathurst, Akina and Odawara Pikes Peak. Please report tracks that go wrong.

## Use it

1. From this project's **Releases**, get `Assetto-to-GT4-converter.exe` (Windows) or `Assetto-to-GT4-converter.html` (any computer, open it in Chrome or Edge).
2. Press **New project** and choose a track or car folder from Assetto Corsa's `content`, a ZIP, or a finished GT4 track.
3. Change what you like, look round in **3D** and **Ride**, then press **Export to GT4**.
4. In the game: **Settings > Mods**, add the ZIP. The track is in **Quick race**.

The `.exe` is not signed, so Windows may warn about it the first time: *More info*, then *Run anyway*.

## What it does

- **Projects** that save by themselves on your computer, with the original files
- **Game menu:** the page the track is listed on (World Circuits, Original Circuits, City Courses, Dirt and Snow), its short name, description, picture, logo and version
- **Road:** see and repaint what the cars really drive on, drag the walls, change the dust
- **Race:** rolling or standing start, up to 32 grid places you can drag, a pit lane with six boxes (also one that leaves through a tunnel under the track), computer drivers that practise the track in every kind of car (or one you choose)
- **Replay cameras:** the track's own TV cameras (`data/cameras.ini`) are used by themselves, several sets in turn, with helicopter shots; import other `cameras.ini` files, move and zoom each camera, watch a lap, save them as a file. Works on finished mods too
- **Anime style:** the whole field down a long lens at the start, far cameras among the hills, tilted kerb shots, drones that lead, follow, swing round or let the car go by, and a few close-ups a lap, each a different one: badge, door, wheel, side by side, or knocked away as the car rushes at the camera
- **Pick your own angles:** see every shot of the lap in pictures, click one, and choose another angle for that stretch from dozens of previews
- **Pick an angle by its picture:** the converter draws every shot of a lap, and for any stretch some twenty angles to choose from, the mod's own among them
- **Menu flyby:** flights over the start, the best corner and the tallest building, made by themselves
- **Sounds:** crowds at the stands, cheering as cars go by, water, wind, and an echo in tunnels, placed by looking at the track, or by hand with a click on a grandstand. The recordings are the game's own, from the player's disc
- **Land where the track has none:** plain hillsides are worked out below and behind the road, so replay cameras do not look into empty space
- **Sectors:** the track author's own timing lines (`AC_TIME_1`, `AC_TIME_2` ...) are found in the model, so the game shows section times and gaps there; or set the lines yourself
- **Bumps and sparks:** low waves in the road before corners and in dips, where low cars touch down at speed. An effect like any other: drag it, resize it, take it out again
- **Bring this mod up to date:** one button gives an older mod replay cameras, sounds and section times
- **Scenery:** hide, recolour or replace any material; choose how much is drawn. What cannot be seen from the track is left out, for more frames a second
- **Sky and weather:** day, evening, night, rain, thunderstorm; the night lights are here too
- **Night lights:** a track's own lamps, lit windows, screens and coloured buildings come on at night (read from the track's night settings, inside it or in the extension folder beside it; without any, lamps are found by their names); choose the colours yourself, or light things that are dark
- **Effects** laid on a stretch of road and dragged along it: fog, anime-style fog, ground mist, puddles, wet road, fallen leaves, sand
- **Cars:** body, paint, interior and power figures, on a base car from your own disc
- Circuits, one-way mountain roads and very large maps (Odawara, 41 km)

## Known limits

- Up to 6 cars in the Arcade menu; more only in a custom race or online. Online, everyone needs the same ZIP.
- One-way roads: set Laps to 1.
- No change from day to night during a race. Lightning covers the whole track.
- The colours of night lights stand still during a race; animated ones show one moment.
- Night lights, ground mist, fallen leaves, sand, helicopter shots, track sounds, section times and bumps are new and have had little testing in the game.
- Giant tracks need a lot of memory (about 3 GB).
- Encrypted mods are refused.

## Sharing converted tracks

A converted track holds no data from a Gran Turismo disc. It is still the work of the person who made it for Assetto Corsa: **ask them before you share it**, and keep their name on it. Please do not add tracks, cars or disc images to this project.

## For developers

Plain JavaScript, no packages to install. Open `src/index.html` in a browser to try a change. `python build.py` makes the single offline file in `dist`.

The Windows app is that same file in an Electron window. With Node.js installed: `python build.py`, then in `desktop`: `npm install` and `npm run build`. The `.exe` comes out in `desktop/out`. GitHub also builds it by itself for every published release (`.github/workflows/windows-app.yml`). Linux and Mac versions are welcome.

| File | What it does |
|---|---|
| `projects.js` | the first screen, saving projects and their files |
| `trackapp.js`, `studio.js` | the track editor: opening, the map, the 3D view and its tools |
| `track.js` | tracks: the lap, road surface, walls, scenery, the mod's files |
| `drivers.js` | the computer drivers: practice laps and pace |
| `align.js` | lays an imported `cameras.ini` over a road whose starting point was lost |
| `fill.js` | the hillsides the track itself lacks |
| `sectors.js`, `bumps.js` | the lines for section times; bumps in the driven road |
| `tv.js`, `sounds.js` | the Replay cameras and Sounds pages; where sounds are placed |
| `menu.js` | the track's page in the game's menus: list, names, pictures |
| `edit.js` | surface types, painting, materials, dust |
| `zones.js` | effects on stretches of road |
| `hidden.js` | finds what cannot be seen from the track |
| `grid.js`, `cameras.js`, `daytime.js` | starting places; replay cameras; evening and night |
| `open.js` | finished mods opened again |
| `core.js`, `app.js` | cars: reading `.kn5` files, converting, the car editor |
| `textures.js`, `files.js`, `ui.js` | pictures; folders and ZIPs; the menus' arrows |
| `builder.js` | GT4 Revisited's course builder as WebAssembly (`tools/track-builder`) |
| `meshopt.js` | meshoptimizer's simplifier |
| `basetrack.js`, `sample.js`, `sampletrack.js` | made-up data: a starting track and the examples |

## Credits

Made by SlaYeR with the help of Claude, an AI by Anthropic. Built on the work of others; their licences are in `licenses`:

- [GT4 Revisited](https://github.com/matt-pulsipher/GT4-revisited) and GT3 Revisited by Matthew Pulsipher and contributors (MIT)
- [GT4 SpecII Revisited](https://github.com/sxdot/GT4-SpecII-Revisited) (MIT)
- three.js, fflate, meshoptimizer, tex-decoder (MIT)
- The font Archivo (SIL Open Font License)

An unofficial fan project. Not connected with Sony, Polyphony Digital, Kunos Simulazioni or the GT4 Revisited team. Gran Turismo and Assetto Corsa are trademarks of their owners.
