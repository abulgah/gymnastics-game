# Credits

## Sound (Freesound)
- [01-30 Footsteps, Wood, Barefoot, Running 2.wav](https://freesound.org/people/SpliceSound/sounds/369638/) by SpliceSound, CC0 1.0
- [Body Hitting Mat.aif](https://freesound.org/people/MAJ061785/sounds/85532/) by MAJ061785, CC BY 3.0
- [Cheer 2.wav](https://freesound.org/people/jayfrosting/sounds/333404/) by jayfrosting, CC0 1.0
- [Heavy Cheering from Students in a School Auditorium](https://freesound.org/people/ElevatorFan2020/sounds/852097/) by ElevatorFan2020, CC0 1.0
- [Small Clap](https://freesound.org/people/kellieskitchen/sounds/209989/) by kellieskitchen, CC BY 3.0
- [Sports Hall Ambience, Walla](https://freesound.org/people/Kinoton/sounds/506454/) by Kinoton, CC0 1.0
- [Springboard A.wav](https://freesound.org/people/lmbubec/sounds/119793/) by lmbubec, CC0 1.0
- [Springboard B.wav](https://freesound.org/people/lmbubec/sounds/119794/) by lmbubec, CC0 1.0
- [Springboard C.wav](https://freesound.org/people/lmbubec/sounds/119795/) by lmbubec, CC0 1.0
- [awww 01.wav](https://freesound.org/people/tim.kahn/sounds/336998/) by tim.kahn, CC BY 4.0

All clips are shortened; some are layered or slowed.

## Music (Freesound, all CC0 1.0)
- Menus: [Electro Hip Hop Beat](https://freesound.org/people/Seth_Makes_Sounds/sounds/719540/) by Seth_Makes_Sounds
- Home gym: [Rock Keeper](https://freesound.org/people/WelvynZPorterSamples/sounds/621380/), the oaks: [One](https://freesound.org/people/WelvynZPorterSamples/sounds/621376/), arenas: [Throttle](https://freesound.org/people/WelvynZPorterSamples/sounds/621382/), all by WelvynZPorterSamples

## Models, textures and light
- The gymnast is built by `tools/gymnast.py` from the [MakeHuman](https://github.com/makehumancommunity/makehuman) base body and its face and expression shapes, CC0 1.0. Her skin, hair, brow, lash and eye pictures start from MakeHuman's own (CC0 1.0, from Ubuntu's `makehuman-data` package) and are reworked by `tools/skin.py`. She isn't based on any real person. Her head, face picture and hair were sculpted for this game with [Tripo](https://www.tripo3d.ai) from invented pictures, and are fitted to that body by `tools/head.py`.
- The player's own gymnast (`client/models/athlete.glb`, `head_*` and `body_*` in `client/assets/girl`) was generated from a written description in [Tripo Studio](https://www.tripo3d.ai) and fitted to our skeleton and expressions by `tools/athlete`. She is an invented adult, not based on any real person. Everyone else is the MakeHuman gymnast above.
- [Poly Haven](https://polyhaven.com), CC0 1.0: wrestling_gym (light), wood_floor, terry_cloth, fabric_leather_02, box_profile_metal_sheet (the gym roof), sunny_vondelpark (the park and its light, and the view through the front doors).
- The gym's floor, block walls and mats are drawn by `tools/surfaces.py` with photos from [Poly Haven](https://polyhaven.com), CC0 1.0: white_maple_veneer, beige_wall_001, painted_plaster_wall, leather_white.
- Gym props (`client/models/props.glb`), also [Poly Haven](https://polyhaven.com), CC0 1.0, simplified and set out by `tools/props.py`: SchoolChair_01, boombox, metal_stool_02, korean_fire_extinguisher_01, cardboard_box_01, Megaphone_01, metal_trash_can, medical_box, painted_wooden_bench, industrial_storage_cart, plastic_crate_01, plastic_crate_02, metal_toolbox, clipboard, medical_tape, measuring_tape_01, plastic_bottle_gallon, worn_metal_rack, WetFloorSign_01, modular_airduct_circular_01.
- The gym's equipment (`client/models/equipment.glb`) is built for this game by `tools/equipment.py`. Its plywood starts from white_maple_veneer, also Poly Haven, CC0 1.0.
- The horse is [Hunt Museum - Horse Outside](https://sketchfab.com/3d-models/1cd8a30ce7594f369fbf7f68fc336f02) by The Hunt Museum, CC0 1.0, simplified and repainted.
- Lettering: [Barlow Condensed](https://github.com/jpt/barlow) by The Barlow Project Authors, SIL Open Font License (`client/assets/fonts/OFL.txt`).

## Opening film
- `client/assets/opening.mp4` is made offline and cut together by `tools/opening.py`. The first picture of each shot was drawn with [Z-Image Turbo](https://huggingface.co/Tongyi-MAI/Z-Image-Turbo) and set moving with [Wan 2.2 TI2V 5B](https://huggingface.co/Wan-AI/Wan2.2-TI2V-5B), both Apache 2.0, with the [Turbo](https://huggingface.co/quanhaol/Wan2.2-TI2V-5B-Turbo) speed-up for it by quanhaol, run in [ComfyUI](https://github.com/comfyanonymous/ComfyUI). The gymnast and the places in it are invented and AI-made; she is an adult and isn't based on any real person. Its music and sounds are written in that same tool.

## Movement
- The run is measured from the [Carnegie Mellon motion library](http://mocap.cs.cmu.edu), subject 9, and her dance, leaps, turns and cartwheel from other recordings there (listed in `tools/moves.list.json`), free to use. "The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217."
- Breathing, talking, warming up, clapping and getting up from a fall are from [Adobe Mixamo](https://www.mixamo.com), used under Adobe's terms as part of the game. Only our own converted movement data is here (`client/models/people.json`, made by `tools/mixamo.mjs`); the original files aren't, and mustn't be added.

## Code
- [three.js](https://threejs.org), MIT.
