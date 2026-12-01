# Asset licenses

Stages 01–03 use original, temporary pixel art drawn from geometric shapes in code. There are no third-party game assets.

Record each asset before adding it to the repository or a distributed build:

| Asset/path | Author/source URL | License and version | Changes | Required attribution / notice |
| --- | --- | --- | --- | --- |
| [Location art](frontend/src/game/locationArt.ts), [bedroom map](frontend/src/game/maps/bedroom.tmj) and [landing map](frontend/src/game/maps/landing.tmj) | Original Stage 01–03 artwork and layouts authored in this repository with Codex | Project license pending | Temporary room, furniture, landing and attraction designs | No third-party attribution |
| [Avatar art](frontend/src/game/avatarArt.ts) | Original Stage 01 pixel shapes authored in this repository with Codex | Project license pending | Temporary portraits and walking frames | No third-party attribution |
| [Bursztynek](frontend/src/game/catArt.ts) | Original Stage 03 pixel shapes authored with Codex | Project license pending | Coat, readiness cue and activity frames | No third-party attribution |
| [Matching pictures](frontend/src/challenges/Picture.tsx) and [water drops](frontend/src/styles.css) | Original Stage 03 geometric artwork authored with Codex | Project license pending | Blanket, pillow, basket and counting aids | No third-party attribution |
| [Cat icon](frontend/pwa/icon.svg), PWA PNGs and Android launcher/splash icon | Original Stage 04 pixel art authored with Codex | Project license pending | Raster variants, maskable padding and adaptive Android layers | No third-party attribution |
| [House interiors and Ciocia Hania](frontend/src/game/houseArt.ts), [Tiled room layouts](frontend/src/game/maps), and [activity illustrations](frontend/src/challenges/Picture.tsx) | Original Stage 05 geometric pixel art and layouts authored with Codex | Project license pending | Furniture, decorations, visibly organized props and education icons | No third-party attribution |
| [Garden artwork](frontend/src/game/gardenArt.ts), [garden map](frontend/src/game/maps/garden.tmj), [cat portraits and animations](frontend/src/game/catArt.ts) and [educational pictures](frontend/src/challenges/Picture.tsx) | Original Stage 06 geometric pixel art and layouts authored with Codex | Project license pending | Garden plots, four cat silhouettes and palettes, and bin, shape and length activities | No third-party attribution |
| [Gameplay icons](frontend/src/Room.tsx) and [world markers](frontend/src/game/createRoom.ts) | Original Stage 08.1 geometric drawings authored with Codex | Project license pending | Rotate device, fullscreen, control toggle, quest stars and door markers | No third-party attribution |

For original placeholder assets, note their creator/provenance and whether they are temporary. For generated artwork, record the tool/source, date and relevant usage terms without exposing private prompts or personal information. Retain license text when required. Review fonts, icons, sounds, music, tilesets and sprite sheets separately. Dependency licenses are tracked independently through package metadata and notices.

The Stage 09 basement maps, scene furniture, Iskierka sprite and workshop illustrations are original pixel art and layouts authored with Codex for the project. They use local Phaser drawing commands, SVG paths and editable Tiled geometry. The project license is pending. Third-party attribution is unnecessary. [Maps](frontend/src/game/maps) · [Room artwork](frontend/src/game/workshopArt.ts) · [Cat artwork](frontend/src/game/catArt.ts) · [Challenge illustrations](frontend/src/challenges/workshopPictures.ts)

The Stage 09.1 paw badge is original pixel art. The calm loop is an original synthesized score with no samples. Its Python source gives the MIDI note sequence and renders the bundled MP3 with FFmpeg. The project license is pending. [Paw artwork](frontend/src/game/taskMarkers.ts) · [Score](frontend/scripts/create-calm-loop.py) · [Audio](frontend/src/platform/calm-loop.mp3)

Stage 10 notebook icons, the illustrated flower counter and all handwriting stroke coordinates are original geometric artwork made for Kicimondo. Other counting and matching pictures reuse the existing original art. The project license is pending. [Stroke models](frontend/src/content/handwriting.ts) · [Icons](frontend/src/practice/PracticeArea.tsx) · [Flower](frontend/src/challenges/Picture.tsx)

Stage 11 orchard, meadow and forest maps, pixel scenery, four fictional animal sprites and portraits, nature pictograms, and 12 wide tracing paths were authored for Kicimondo with Codex. They use editable Tiled geometry, local Canvas drawing or SVG paths. The project license is pending. [Maps](frontend/src/game/maps) · [Outdoor artwork](frontend/src/game/outdoorArt.ts) · [Illustrations](frontend/src/content/outdoorPictures.ts) · [Tracing paths](frontend/src/content/outdoorPaths.ts)

Stage 13 station props, skill badge drawings and the twelve training guides are original geometric artwork authored for Kicimondo with Codex. The props use local Canvas drawing primitives and the guides are authored coordinate paths. The project license is pending. [Station artwork](frontend/src/game/trainingArt.ts) · [Skill icons](frontend/src/TrainingSkills.tsx) · [Guides](frontend/src/content/trainingCatalog.ts)

## Etap 14

Sceneria wskazówek, kartki, wysepki i efekty animacji w `frontend/src/game/secretArt.ts` to oryginalna grafika generowana z figur i prostokątów malowanych na Canvas. Zadania korzystają z ilustracji i sylwetek udokumentowanych w poprzednich etapach.
