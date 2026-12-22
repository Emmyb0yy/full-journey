# The full journey, from two cells to birth

One unbroken camera move through the 38 weeks before birth, drawn and scored entirely from code. It picks up where [the fertilization film](https://emmyb0yy.github.io/fertilization/) ends, with two cells in one shell. The cells split, hollow out, hatch and sink into the womb. A flat disc folds into a body, a heart starts, hands and a face appear, and nine months later the head tucks, turns and comes out into daylight. A counter keeps the age the whole way.

No 3D models, no textures, no image files, no sound files. Every shape, light and sound comes from the code in this folder, with three.js vendored for WebGL.

**Live:** https://emmyb0yy.github.io/full-journey/

Demo videos: [landscape](media/full-journey-x-landscape-1920x1080.mp4) and [portrait](media/full-journey-ig-portrait-1080x1920.mp4).

## Run it

```
python3 serve.py
```

Then open http://localhost:8000. Any static server works; the page only needs http because it uses ES modules. Nothing to install. It needs a browser with WebGL 2. The body is shaped in the background while the first scenes play, so jumping straight to week 20 may take a few seconds the first time.

## What you can do

- **Play** (space) runs the 138 second film. Scroll to travel through it at your own pace.
- **Twenty-two scenes**: the marks on the timeline, or the arrow keys.
- **Look around**: drag at any moment, playing or paused. Pinch to move closer. Double click to straighten up.
- **Labels**, **Sound** and **Facts** are along the bottom.

## Two ways to count

The big number counts from **fertilization**. Doctors count from the last period, about two weeks earlier, so the smaller line under it is always two weeks ahead. Birth at 38 weeks here is the familiar 40 weeks.

## The scenes

| Scene | Age since fertilization |
| --- | --- |
| Two cells | day 2 |
| Four, then eight | days 2 to 3 |
| The morula | day 4 |
| The blastocyst | day 5 |
| Out of the shell | days 5 to 6 |
| Taking hold | days 6 to 9 |
| Two bubbles | days 9 to 13 |
| Three layers | day 16 |
| The brain begins | days 18 to 24 |
| First heartbeat | day 22 |
| Buds and a tail | weeks 4 to 5 |
| Hands and a face | weeks 6 to 7 |
| Eight weeks | week 8 |
| Fed by the cord | weeks 10 to 14 |
| Bones and kicks | weeks 14 to 21 |
| Eyes open | weeks 26 to 27 |
| Head down | weeks 28 to 37 |
| Labor, birth, first breath, the placenta, hello | week 38 |

## Published figures

| What | Figure | Source |
| --- | --- | --- |
| Fertilization to birth | median 268 days (38 weeks and 2 days) from ovulation; healthy pregnancies varied by up to 37 days | [Jukic et al. 2013](https://pmc.ncbi.nlm.nih.gov/articles/PMC3777570) |
| Two, four and eight cells, morula, blastocyst | 25.8, 38.3, 58.7, 88.9 and 109.9 hours (medians) | [reference set for euploid embryos, 2024](https://academic.oup.com/hropen/article/2024/4/hoae059/7817811) |
| Blastocyst | 50 to 150 cells on day 5 | [StatPearls, NBK554562](https://www.ncbi.nlm.nih.gov/books/NBK554562/) |
| Hatching, implantation, two layers | days 5 to 6, days 6 to 9, days 8 to 9 | UNSW Embryology, week 1 and 2 |
| Length by stage | 0.4 mm on days 15 to 17, 2 to 3.5 mm on days 22 to 23, 11 to 14 mm on days 42 to 44, 27 to 31 mm on days 56 to 60 | UNSW Embryology, Carnegie stage table |
| Three layers, folding, heartbeat, closed tube | day 16, day 18, days 22 to 23, day 28 | UNSW Embryology, timeline of human development |
| Crown to rump | 5.4 cm at 10 weeks, 11.6 cm at 14, 16.4 cm at 18 | UNSW Embryology, fetal growth table |
| Eyelids open again | weeks 26 to 29 | UNSW Embryology |
| Head down | most babies by about 36 weeks by the doctor's count | [NHS](https://www.nhs.uk/pregnancy/labour-and-birth/if-your-baby-is-breech/), [Cleveland Clinic](https://my.clevelandclinic.org/health/diseases/21848-breech-baby) |
| Labor | cervix opens to 10 cm; head 9.4 cm wide, way into the pelvis 13 cm across | MSD Manual; GLOWM, *Mechanisms of labor* |
| How the baby turns | flexion, internal rotation, extension, turning back | GLOWM, *Mechanisms of labor* |
| First breath | usually within about 10 seconds | Lumen, *Anatomy and Physiology* |
| Placenta | about 22 cm across; cord 55 to 60 cm; usually out in under 30 minutes | *American Family Physician* 1998; [NICHD](https://www.nichd.nih.gov/health/topics/labor-delivery/topicinfo/stages) |

The hour figures come from IVF time-lapse, counted from insemination or injection.

## Modelled

Colors, light, camera and speed. The shape of the body at each of its sixteen ages, built from the published descriptions and not traced from a scan. The number of cells on screen. How clear the skin and the womb are, which is far clearer than in life. The baby's poses, the length and loops of the cord, and the path through the pelvis. The heart is drawn slower than it beats. Length after about 18 weeks is worked back from crown to heel. Labor lasts hours, and here it lasts 13 seconds.

This is one birth: head first, at term, without help. Many are earlier, later, feet first or by surgery.

## Files

- `js/story.js` the facts, the timeline, age and size at each second, and the camera path
- `js/cells.js` the first divisions, simulated cell by cell, then the hollow ball and its hatching
- `js/early.js` the disc that folds and zips into a tube, and lands on the first body
- `js/body.js`, `js/stages.js` one body as a solid formula, and its proportions at sixteen ages
- `js/mesher.js`, `js/bake.js`, `js/bake-worker.js` turn it into one surface that every age shares
- `js/world.js` everything you see, and the light
- `js/glsl.js`, `js/post.js` shared light and noise, and the lens
- `js/overlay.js` counter, scale bar, captions and labels, the same painter for page and video
- `js/audio.js` the soundtrack, worked out from the same timeline: a quiet background, the sounds of what is on screen, and the heart
- `tools/dev/sound-check.mjs` measures how loud each of those three is, scene by scene
- `test/story-check.mjs` checks the numbers: `node test/story-check.mjs`
- `tools/render-video.mjs` renders the film frame by frame (needs ffmpeg, xvfb and the dev packages in package.json)

## Credits

three.js is MIT licensed (`vendor/three-LICENSE`). Fonts are Instrument Serif and Inter Tight, under the SIL Open Font License (`fonts/`).
