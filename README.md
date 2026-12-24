# Procrastination Lab

**[Pull the tower closer](https://amogh-code.github.io/procrastination-lab/)**

![A piazza with a tower, a market stall and a walker](pictures/pull.jpg)

A 3D piazza where you can see why people put things off. The tower is the thing you want, the stalls are the distractions, and your impatience is the camera lens.

Built by Amogh Sai Krishnan. [All my cool projects](https://amogh-code.github.io/)

`index.html` is Home, `product.html` what you do, `about.html` why and what it can't do, `made.html` how it's made, and `play.html` the piazza itself. `tools/pictures.mjs` plays the piazza and takes the screenshots.

## The idea

A reward `H` that is `D` days away feels like `H / (1 + kD)`. A camera standing `1/k` days behind you sees exactly that height. So one number, `k`, is both your impatience and the lens.

## What was tested

| Check | Result |
|---|---|
| Crowd against 3,287 hand-ins from courses it never saw | 86% overlap, day by day |
| Two random halves of the real data against each other | 91% overlap, the best a model could hope for |
| Lens test on 300 made-up people | typical miss 1.37 times, correlation 0.95 |
| Eight rescues | each fails with no tools, can be solved, and needs every tool |

A steady-rate (exponential) curve does as well as the hyperbolic one on this data, so the data doesn't settle the shape. Nobody has tested the lens on real people, or whether any of this makes them procrastinate less.

## Run it

```
python3 -m http.server
node test/check.mjs   # camera, puzzles, lens test, crowd
node test/fit.mjs     # tune and test the crowd on the real data
node tools/stamp.mjs  # before publishing, so browsers fetch the new files
```

No build step and no libraries. The model is in `js/model.js`, the renderer in `js/gl.js`.

## Credits

- Hand-in dates: Kuzilek, Hlosta and Zdrahal (2017), [Open University Learning Analytics Dataset](https://doi.org/10.1038/sdata.2017.171), CC BY 4.0. Counted by day and course from a public sample, keeping hand-ins from 28 days early to 14 days late.
- Fonts: Forum and Alegreya Sans, SIL Open Font License 1.1.
