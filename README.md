# Cube Lab

A Rubik's puzzle app you can install on your phone. Open https://zxt-dev.github.io/cube-lab/ and choose "Add to Home screen". It works offline after the first load.

## Puzzles
2x2 to 21x21, mirror cubes, Fisher, Axis, Windmill, Ghost, Pyraminx, Skewb, Megaminx, Kilominx, Square-1, 1x2x3, 2x2x3, 2x3x3, 3x3x1, Rubik's Clock, Rubik's Snake, Infinity cube, Yoshimoto star cube.

## Features
Auto-solve and hints, step-by-step methods, an OLL and PLL trainer (all 57 and 21 cases), camera scan (2x2 to 6x6) or tap to paint, timer with daily scramble, graph and backup, colours and metallic finish, turn speed, sounds, vibration, full screen, English or Hindi menus.

## Limits
- Guides and step descriptions are in English.
- Computer solutions for large and unusual puzzles are correct but much longer than a person would use.
- The snake checks that shapes do not overlap at rest, not while a joint is swinging.
- The Infinity cube shows a folding cycle; it is not an exact model of the hinges.

## Development
No build step and no dependencies. Run `python3 -m http.server` to try it, `node test.js` to check the solvers. Bump the cache name in `sw.js` when you release.
