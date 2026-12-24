# The player's gymnast

Fits two generated models (a body and a detailed head) to the skeleton and expressions of `client/models/gymnast.glb`.

These scripts read and write in one working folder and were run there in this order:
`dump` (Blender), `prep`, `reg`, `front`, `lm`, `smooth`, `headlow` with `scipy_free`, `join`, `build`, `neck`, `tex`, `export` (Blender).

The two source models are not in the repository, and paths are written for `work/athlete`, so check them before running again.
