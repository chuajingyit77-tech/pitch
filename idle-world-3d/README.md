# 栖境 · Idle Worlds

A 3D idle screen for office computers. Every computer gets its own living world that runs as a
screensaver, and anyone walking past can feed the residents.

| # | World | Inspired by | Residents | Food |
|---|---|---|---|---|
| 1 | 深蓝 · 珊瑚礁 | ABZÛ, Endless Ocean | clownfish, tangs, angelfish, turtles, schools | 鱼食 |
| 2 | 锦鲤 · 庭院池塘 | Sekiro, Ghost of Tsushima | koi in 11 varieties | 鱼食 |
| 3 | 芒原 · 狐与鸟居 | Ghost of Tsushima | foxes, white foxes | 油豆腐 |
| 4 | 晴岛 · 热带海岛 | Sea of Thieves, Animal Crossing | crabs, gulls, turtles, dolphins | 小鱼干 |
| 5 | 雨林 · 瀑布与萤火 | Ori, Horizon | tree frogs, macaws, morpho butterflies | 热带水果 |
| 6 | 云海 · 蟠桃仙境 | Kung Fu Panda, Chinese celestial paintings | tai-chi tortoise, cranes, blue spirit birds | 蟠桃 |

## What makes each computer's world its own

- On first launch the browser generates a world seed. Layout, rocks, coral, koi patterns and
  resident names all come from it, so no two computers look the same. It is stored in
  `localStorage` (key `qijing-v1`) together with resident growth and feeding counts.
- The computer's name is editable in the top-left corner and in Settings.
- Light follows the real local time: dawn, day, golden hour, dusk and night all differ.
  Settings can pin a manual time.

## Using it

- Click water or ground to feed. Space scatters a handful. Drag to look around, scroll to zoom.
- Keys `1`–`6` switch worlds, `F` fullscreen screensaver, `M` sound, `H` hide the HUD.
- After 8 seconds without input the HUD fades and the camera drifts: screensaver mode. It keeps the
  full frame rate; Settings can switch on 30 fps power saving for it, and rotate through the worlds
  every 10/30/60 minutes.
- Quality is automatic and never reloads the picture. The detail tier comes from the device (phones
  and tablets `low`, integrated GPUs `medium`, others `high`). Rendering resolution then adapts to how
  fast this device actually draws, judged against the screen's own refresh rate. It steps down when
  frames are slow on average or keep missing refreshes, and tries one step sharper than the tier's
  budget after a long smooth stretch. Only when even the smallest picture cannot hold the refresh
  rate does it settle at an even 30 fps, which looks smoother than a ragged 40. Each world remembers
  its level and starts there next time.

## Learning from the guardians

Each world can have a guardian, an animal that lives there and teaches short lessons the way NPCs do in a
game (the koi pond's old grey heron is the first). The **学习** button opens a board of the guardians and their
lessons; a guardian standing in its world wears a small gold **!** while it has lessons left, and tapping it
starts a conversation. Picking a lesson calls the guardian in: the heron flies to the pond, the camera closes
in, and it talks line by line (a tap goes on), asks questions with a few answers to choose from (a wrong answer
is explained, then asked again), shows a card of the key points, and the first time a lesson is finished gives
a badge and a new resident (the heron's gift swims across in front of it). Stars count the questions answered
right first time. Progress, stars and badges are saved per computer; a lesson put down halfway carries on from
there. The board keeps each finished lesson's key points to look up later.

A board or conversation left open on an unattended screen is put away after two minutes, progress kept.

A screen that is not connected to the company shows the two demonstration lessons in `lessons/index.js`, with
progress saved on that screen. The company's own lessons never go into this repository (it is public): they live
in the learning backend, described next.

## The company's lessons and learning records (学习管理)

A screen connected to the learning backend (Supabase project `qijing-learning`; the database is in `backend/`, the
connection in `lessons/backend.js`) shows the company's published lessons instead of the demonstration ones, and
whoever learns signs in first: they tap their name and enter a 4-digit PIN. Everything they do in a lesson goes into
their own learning record (学习档案): where they are in each lesson, stars, badges, every first answer, time spent.
The board then shows them their record, and the questions they got wrong, to answer again with the guardian (错题回顾).
The heron greets them by name. A screen that loses the network keeps what happened and sends it when it can; each
batch is counted once, even if it has to be sent twice.

- **Shared screens** (the office iPad) are connected once with a setup code from the admin page, typed in Settings →
  公司学习. The person learning is signed out after 3 minutes without a touch.
- **The staff's own phones and computers** are connected with a team code: the admin page makes a link ending in
  `#join=XXXX-XXXX`, to share in a work chat. These personal screens stay signed in.
- **The admin page**, `admin.html` (the same address as `play.html` with `admin.html` at the end), is where admins
  sign in with a login and password (the first account is made with an invite code) to write and publish lessons
  (by hand, or from an AI's draft of a procedure pasted in), see how each lesson goes question by question, add the
  staff (one by one or a whole pasted list), connect screens and read everyone's learning record.
- **Drafts from Google Drive and from how staff learn**: a scheduled Claude task reads the company's Drive library
  every night and leaves a draft lesson for each new or changed procedure or case, and a short reinforcement lesson
  for a question staff keep getting wrong (`backend/README.md`, "The drafting job"). Nothing reaches a screen until an
  admin publishes it.
- **Courses on the board**: a lesson's first tag names its course (the new-staff week, the advanced course, 岗位课 and
  a role, cases, reinforcement), and the board shows one heading per course with how much of it the learner has done.
  The lessons for everyone and the learner's own role (matched from the department the admin gave them) come right
  after the new-staff week; other roles' lessons are folded until opened.
- **Guardians in other worlds**: the island (晴岛) has its own, a bottlenose dolphin that now and then swims in to the
  dock and holds its head out of the water; it teaches the company's marketing and sales lessons. The rainforest (雨林)
  has a scarlet macaw that now and then flies in to one of the low branches over the pool, folds its wings and looks
  about; it teaches the contract lessons (it bobs its head at a right answer, shakes it at a wrong one, and spreads its
  wings when a lesson is learnt). In the cloud sea (云海) an old master tortoise practises tai chi on the jade terrace
  under the peach tree, his disciples (the resident tortoises) round him; called, he turns to whoever has come and
  bows, and he teaches the finance lessons, the 名企之道 course and the KPI lessons (a slow nod and a stroke of his white
  beard at a right answer, a shake of the head and a raised palm at a wrong one; when a lesson is learnt he draws a
  great circle with both arms and gathers a ball of golden qi between his palms that rises and bursts). A lesson's
  guardian is chosen on the admin page. The board puts first the guardian
  whose lessons come next for the learner, and marks the one that teaches their own role (你的岗位课).
- **Calling the guardian in the world**: with up to three lessons it offers each of them; with more (a company's
  courses) it offers what to do next, at most five choices: carry on with the lesson put down halfway, the next one (the
  learner's own courses in the board's order, then the demonstration lessons, then other roles'), the wrong answers
  to answer again, the whole board, or later. When the next lesson is another guardian's, it says so
  (下一课：…（去晴岛找海豚）) and picking it takes the learner to that world, where that guardian comes.

On a short screen (a phone held sideways) the conversation is laid out compactly, so that the longest line, question,
menu and card of key points still fit with the guardian's name above them (`tools/qa/talkfit.cjs` checks ten screen
sizes).

Everything a screen or the admin page asks of the backend goes through functions that check a device, session or
admin token first; the tables themselves cannot be read through the API at all (`backend/README.md`).

## Stability (no flashing)

The picture is kept steady on purpose:
- No reload or black fade ever happens except when you switch worlds yourself.
- Anti-aliasing (MSAA) is on every tier, including phones, and cut-out leaves and grass get smoothed edges.
- Before bloom, every frame is cleaned of NaN/Inf pixels and of extreme one-pixel highlights.
- Point lights have a small physical radius, so a lamp never burns a hot spot into a nearby surface.
- Exposure, bloom and grading ease toward each world's settings instead of jumping.
- The sun moves in one-minute steps, each glided over about two seconds. Shadow edges neither shimmer every
  frame nor jump. The key light fades out and back in at dusk and dawn rather than snapping from sun to moon.
- While someone is looking, the camera holds perfectly still; the gentle drift and bob only run in
  screensaver mode.
- There is no animated film grain, only a static dither.
- There is no backdrop blur over the 3D view, and no tap-highlight flash on phones.
- A lost GPU context (driver reset, phone memory pressure) shows a calm "restoring" message and
  rebuilds itself.
- Frames are capped at ~75 fps on 120/144 Hz screens. Skipped frames are always whole screen refreshes,
  and animation advances in whole refresh intervals, so motion stays even although browser timers
  wobble by a millisecond or two (Safari rounds them to whole milliseconds).

## An always-on iPad (or any kiosk screen)

`play.html` is the same app as a stand-alone, full-screen page with no login. It works in Safari 14 and
newer, which means iOS / iPadOS 14.x and later; it has been tested on an emulated iPad Air 3 running
iOS 14.8. Safari 14 has no import maps (a vendored es-module-shims supplies them) and only WebGL 1 (the
app then renders through a WebGL 1 path; see SCENES.md). It is served straight from this public
repository:

    https://raw.githack.com/chuajingyit77-tech/pitch/idle-worlds-3d/idle-world-3d/play.html

To set the iPad up:
1. Open the link in Safari. Tap Share, then "Add to Home Screen". The home-screen icon opens it full
   screen, without the address bar.
2. Settings → Display & Brightness → Auto-Lock → Never. Keep the iPad on its charger.
3. Optional: Settings → Accessibility → Guided Access (triple-click the side or Home button to start)
   keeps it locked to the world.

If the world has not started 30 seconds after the page opened (most often the network was not up yet when the iPad
woke), the page says so and tries again by itself a minute later, up to five times in a row.

iPads and phones use the `low` tier: fewer creatures and plants, no shadows, and a picture of about
1.2 megapixels that adapts to what the device sustains at 60 fps (see Quality above). Every 15 minutes
the page checks `version.json`. When a new build has been pushed, it reloads by itself during
screensaver mode, after saving the world. The home-screen icon always opens the newest build.

If that host is ever unavailable, turn on GitHub Pages for the repository (Settings → Pages → branch
`idle-worlds-3d`, folder `/`). The page is then at
`https://chuajingyit77-tech.github.io/pitch/idle-world-3d/play.html`.

`play.html` and `version.json` are generated: after changing anything, run
`python3 idle-world-3d/tools/build_standalone.py`.

## Setting it up on several office computers

- Open the same link on every computer. Each browser keeps its own world, seed, residents and
  feeding history.
- To pin a computer to one world, add an anchor to the link: `#reef`, `#koi`, `#meadow`,
  `#island`, `#jungle` or `#cloudsea`.
- When leaving the desk, press `F` (or the fullscreen button). After 8 seconds the HUD fades and the
  world becomes a screensaver; anyone walking past can click to feed.
- For an always-on display, keep the page open in a full-screen or kiosk browser window, or set it
  as an interactive live wallpaper with a tool that accepts web pages (for example Lively Wallpaper
  on Windows). A classic OS screensaver closes on the first mouse movement, so feeding only works
  in a browser window or live wallpaper.

## Running locally

It is a static site. Serve the folder (any static server) and open `index.html`; three.js r160 is
loaded from jsDelivr through the import map. The page markup omits `<html>/<head>/<body>`
because the artifact host adds them; browsers handle that fine.

```
npx http-server idle-world-3d -p 8080
```

## Structure

- `app.js` — renderer, post-processing (MSAA scene pass with HDR sanitize, bloom, ACES/AgX, grading,
  vignette, dither, tilt-shift), dynamic resolution,
  camera rig, feeding input, residents, save data, idle mode, ambience, HUD.
- `lib/util.js` — seeded randomness, simplex noise, canvas textures, GLSL snippets, wind sway,
  solar time-of-day model.
- `lib/fish.js` — procedural fish: body/fin geometry, painted texture atlases with scale normals,
  koi varieties, a swim shader with travelling body waves, instancing and steering.
- `lib/audio.js` — synthesised ambience (waves, rain, wind, birds, insects, chimes, pads).
- `scenes/*.js` — one world per module. See `SCENES.md` for the authoring guide.
- `lib/guide.js` — the guardians' lessons: the board, the conversation (typed lines, questions, the key-point
  card, the completion banner and rewards), the marker over a guardian and saved progress. A world with a
  guardian describes it as `guardian` in its build() result (`scenes/koi.js`: the heron; `scenes/island.js`: the
  dolphin, built in `scenes/island/guardian.js`; `scenes/jungle.js`: the macaw, built in `scenes/jungle/guardian.js`;
  `scenes/cloudsea.js`: the tortoise, built in `scenes/cloudsea/guardian.js`). `lib/rig.js` is the guardians' shared
  building kit (parametric surfaces into one skinned mesh, exact springs).
- `lessons/index.js` — the guardians and their lessons (content only).

## Credits

- Fox: model by PixelMannen (CC0), rigging and animation by tomkranis (CC BY 4.0),
  glTF conversion by AsoboStudio and scurest (CC BY 4.0).
- Parrot, Flamingo, Stork: mirada / ro.me, from the three.js examples.
- Barramundi Fish: Microsoft (CC0).
- Photo fish (the reef's barracuda, red sea bream and grunts, the island's horse mackerel and grunts): models and
  photographs from the Fish Kit by なちゃっと (CC0 1.0, https://cda-social.github.io/fish/), packed for these worlds by
  `tools/photofish_pack.py` (only the kit's models are used; they swim with our own shader, `lib/photofish.js`).
- Water normal maps: three.js examples.
- three.js (MIT). Everything else — the other fish, plants, terrain, sky, sound — is procedural.
