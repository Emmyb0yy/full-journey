# Build prompt: the full journey, two cells to birth

Build an interactive 3D film of **human development from the first two cells to birth** as a web page: one unbroken camera move, about 138 seconds, twenty-two scenes, no stage skipped, birth included. Viewers can play it, scroll through it, jump between scenes, and drag to look around at any moment. A counter shows the age the whole way.

It should feel like the best biology documentary you have seen, shot by a camera that can live inside the womb. Not a diagram, not a slideshow, and never a cut.

## Hard rules

- **Everything from code.** No 3D models, no textures, no image files, no audio files.
- **three.js with WebGL 2**, vendored locally, ES modules with an importmap, no build step, no requests to other sites.
- **One continuous shot.** Every change is growth or a camera move. No fades to black, no visible swaps.
- **Clinical, warm, never graphic.** Birth is shown through see-through tissue and bone, as in a textbook. The birth itself stays free of blood and outside anatomy.
- **Very little text**: the counter, a scale bar worked out from the camera on every frame, a short scene name, one or two plain sentences, a few pinned labels. No em dashes.
- Smooth on a recent laptop. Trade resolution for frame rate automatically. Works on a phone in portrait.

## The counter

Count from **fertilization**: days for the first two weeks, then completed weeks. Under it, smaller, the doctor's count, which starts two weeks earlier. Then a row of 38 marks that fill week by week. Birth is 38 weeks, 40 by the doctor's count.

## Real figures

- medians: two cells 25.8 h, four 38.3 h, eight 58.7 h, morula 88.9 h, blastocyst 109.9 h
- hatching days 5 to 6, implantation days 6 to 9, two layers by day 9, three layers day 16, folding from day 18, heartbeat day 22, tube closed by day 28
- greatest length: 0.45 mm day 16, 2.7 mm day 22, 5 mm day 30, 13.5 mm day 44, 30 mm week 8, 54 mm week 10, 116 mm week 14, 164 mm week 18, 232 mm week 24, 293 mm week 32, 340 mm at term
- eyelids open again at about 26 weeks; most babies turn head down before term
- cervix opens to 10 cm; head 94 mm wide; way into the pelvis about 110 by 130 mm
- birth: chin tucks, head turns, passes under the arch, tips back, shoulders follow
- first breath usually within 10 seconds; placenta 22 cm across, usually out within 30 minutes; median 268 days from ovulation to birth

Label everything else **modelled** in a Facts panel, and say that this is one kind of birth among many.

## The scenes

1. **Two cells** in a clear shell, drifting over beating cilia. 2. **Four, then eight.** 3. **The morula** presses tight. 4. **The blastocyst**: go inside the hollow and look at the inner cells. 5. **Out of the shell**: it squeezes through a tear in a figure of eight. 6. **Taking hold**: it lands on the ceiling of the womb, and the lining is cut open to show glands, vessels and the embryo sinking in. 7. **Two bubbles** with a disc between them. 8. **Three layers**: cells dive through a groove, seen in a cut edge. 9. **The brain begins**: ridges rise, meet and zip shut both ways from the neck. 10. **First heartbeat**: a tube that twitches, then loops. 11. **Buds and a tail.** 12. **Hands and a face.** 13. **Eight weeks.** 14. **Fed by the cord**: pull back to placenta, cord and sac. 15. **Bones and kicks**: the skin clears and the skeleton glows. 16. **Eyes open**, face to face. 17. **Head down**: fat, hair, a slow turn. 18. **Labor**: look down at the ring of the cervix opening with each wave. 19. **Birth**: side on, through the pelvis, as red gives way to daylight. 20. **First breath**: blue to pink. 21. **The placenta** follows. 22. **Hello**: on a soft sheet under a striped blanket, eyes on you.

## Light and colour

- Inside the body: deep crimson falling to peach, light **behind** the subject so every edge glows. Darker for labor. Warm ivory daylight from the moment of birth, with dark text.
- Early cells gold, the future baby coral, the three layers violet, red and yellow, the placenta magenta.
- Young skin is clear with visible vessels and turns solid week by week.
- Real depth: soft foreground and background, haze, drifting specks.

## How to build it

- **Story module, pure numbers, no three.js:** facts, events, age as a monotone curve of film second T, length as a curve of age in log space, camera keys smoothed by a gaussian. The whole film is a function of T. Test it in Node.
- **Work in millimetres per scene unit** and let that unit grow with the embryo, so the scale bar is always true.
- **First cells:** simulate soft spheres that divide and push, record the run, then draw each cell as a ball cut flat where it meets its neighbours, the shell and the hollow.
- **Disc to tube:** one parametric sheet with ridges, a groove, a zip front that moves both ways, side folds and a curl. In the last seconds blend each point onto the surface of the first body.
- **The body:** one signed distance formula with about seventy numbers: spine angles, trunk widths, head, brow, cheeks, nose, lips, ears, limbs by inverse kinematics, five fingers and toes. Write sixteen sets of numbers, from day 30 to newborn.
- **One mesh for all ages:** mesh one neutral pose, then for each age move every point with the nearest limb or bone and slide it onto that age's surface. Store the ages in a float texture and blend them with Catmull-Rom on the graphics card. Shape them in workers while the first scenes play.
- **Eyes** are painted in the skin shader from two coordinates stored on each point, so lids stay sharp at any distance: almond opening, large dark iris, two highlights, shadow from the upper lid, one blink.
- **Womb, canal, cord, heart:** tubes along curves. The canal's width follows whatever is inside it.
- **Lens:** write a signed blur to a second target, gather on a golden-angle spiral, then bloom, light shafts, a filmic curve and light grain. Thin clear films must not write to the blur target.
- **Sound:** worked out sample by sample from the same timeline, in three layers you can measure apart: background, womb, heart. The background is a few soft low notes, about 30 dB below full level, and it never swells with the camera. No wind, no whooshes, no hiss: the only noise in the film is three quiet breaths after birth. Every sound belongs to something on screen: two soft notes parting for each split, small wet drops for the bubbles and the zip, a dull bump for each kick, a low swell for each contraction, a few soft bells at birth. Fade the background to near silence just before the first heartbeat, let the heart play alone in time with the picture, then bring the background back underneath it. No limiter and no loudness lift at the end, since both raise the quiet parts. Measure the loudest moment, the fastest rise and the level above 2 kHz over the whole film.
- **Film:** a script that renders the same scene frame by frame to 1920×1080 and 1080×1920.

## Check before you call it done

- Look at stills from every scene in both shapes of frame, and measure the change between neighbouring frames through the whole film. Nothing may pop.
- The counter, the captions and the size on screen agree at every second.
- The newborn's face gets as much time as everything else together. If it looks like a doll or an alien, keep going.
- A midwife could watch it without wincing.
