# NetHack FPS II · The Hollow Crown

**[Play in your browser](https://nan3333.github.io/nethackfps2/)**

A browser-based roguelike with first- and third-person views built with Three.js and Web Audio. It follows [the original experiment](https://github.com/nan3333/nethackfps). The rules are an original implementation inspired by [NetHack's turn economy](https://github.com/NetHack/NetHack/blob/NetHack-5.0/src/allmain.c) and [Guidebook](https://github.com/NetHack/NetHack/blob/NetHack-5.0/doc/Guidebook.mn). This project is independent of the NetHack team and implements a subset of those concepts. It runs entirely in the browser.

## Screenshots

| The Hollow Crown | First person · Frost Chapel |
| --- | --- |
| ![The title screen with a goblin guarding the entrance](docs/screenshots/title.jpg) | ![Facing a rime moth in the blue light of the Frost Chapel](docs/screenshots/frost-chapel.jpg) |
| **Third person · Lightning Bolt** | **Character and spellbook** |
| ![A Warden casting lightning at a Hollow Guard](docs/screenshots/lightning.jpg) | ![The character sheet with equipped gear, backpack, spellbook and hotbar](docs/screenshots/character.jpg) |
| **Learning Fireball** | **Clockwork Vault** |
| ![A flame rises from the open Codex of embers](docs/screenshots/reading.jpg) | ![A brass sentinel guards the gear-lined hall on depth nine](docs/screenshots/clockwork.jpg) |

## Play locally

Open **play/NetHack FPS II.html** in a modern browser with WebGL 2. Double-clicking the project's **index.html** also opens this offline build. To generate or refresh it from a checkout, install Node 22.12 or newer and run `npm ci` followed by `npm run standalone`. Local saves depend on browser storage support for file URLs. Moving the file or switching to another browser or origin may start a different save.

For live source changes, run `npm run dev` and open the local URL it prints. The files in **dist/** require an HTTP server. Use `npm run preview` to serve them after a build.

The title screen offers **Start playing** for a Warden run or **Choose character** to name a Warden, Hexblade or Reaver and enter an optional numeric seed. With an existing save, **Continue** resumes the run and **New descent** opens character creation. Use the arrows around the class name or the left and right arrow keys to preview each class with its starting gear and stats. A new game opens with **The Buried Bells**, a short illustrated scroll explaining your mission. **Enter the Undercroft** begins the run and replaces any previous save. **Continue** skips the scroll. Press **P** in the dungeon to return to the title screen.

**Difficulty** is set in character creation. Start playing defaults to Normal. Continue keeps the saved difficulty. Saves from before the difficulty selector are labeled Classic. Their descent has fixed populations, and they get Normal-strength defenders on the return climb without extra patrols.

| Difficulty | Crown depth | Extra monsters at generation | Enemy HP | Patrol check | Maximum arrivals per floor |
| --- | --- | --- | --- | --- | --- |
| Normal | 8 | 0 | 100% | 45 turns | 2 |
| Veteran | 10 | 2 | 130% | 30 turns | 3 |
| Nightmare | 12 | 4 | 150% | 20 turns | 4 |

New enemies get 1 extra HP on depth 1, then 2 more per floor, with an additional point on entering the Black Forge and the Cinder Pits. The difficulty multiplier applies after these bonuses. Patrols and returning enemies follow the same curve. Already generated monsters keep their saved health.

On the descent, each floor tracks the turns you spend there, including return visits. A patrol check can send one enemy from an unoccupied tile four to seven squares away, out of sight and connected by an open route. When there's no suitable spot, the check is skipped. The first seven floors share the same layout and loot across difficulty levels for a given seed. Older runs that already generated the throne room keep it on depth 8. Other runs use the new route for their saved difficulty.

**High scores** lists the ten best finished runs in this browser. Earn 100 points per floor reached, 125 per character level gained, 40 per kill, one per gold held and 5,000 for returning the crown. Fewer turns win a tie.

**The descent.** Defeat the Cinder King on the final floor. The character selector and opening scroll show the Crown depth. Newly generated floors from depth 4 onward have a guard near the exit or throne. The automap remembers visited tiles and opened doors. The journal records your seed and recent events.

**The escape.** Pick up the Hollow Crown and climb back to depth 1. Take the up ladder there to win. Each upward trip with the crown replaces the enemies on the destination floor. Each climb adds one effective depth, reaching 15, 19 or 23 at the entrance. The first returning floor has nine defenders plus your difficulty bonus. Another defender joins every two floors, with more frequent patrols and one extra patrol slot per floor. Enemies start at least four tiles from the landing. Rooms, opened doors, loot, shops, spent altars and your hound carry over. Repeating a climb refreshes the enemies at the same strength.

**Homecoming.** The final ladder takes you to the town square, where the bells ring again. Your hero wears your armor, and any recruited hound comes home too. Press **Space**, **Enter**, **Escape** or the **Skip** button to jump to the results. The game records your score before the scene begins.

| Action | Control |
| --- | --- |
| Capture the mouse | Start or continue on desktop. Click the dungeon to recapture for free. |
| Look | Move the mouse without dragging or use the arrow keys |
| Zoom out to third person or in to first person | Mouse wheel down or up. Press V or tap the camera button in Character or Controls to toggle. |
| Orbit the hero in third person | Hold the right mouse button and move the mouse. Release to swing back behind your character. |
| Move and strafe | W A S D |
| Strike | Left click, 1 or walk into an enemy |
| Use slot 2 (lightning bolt or frost nova by default) | Right click or 2 |
| Cast lightning bolt even after learning frost nova | F |
| Jump in place for one turn | Space |
| Take, climb, open, trade, feed | E while standing on a tile or facing an adjacent one |
| Hotbar slots for health, mana and bread by default | 3, 4, 5 |
| Search for traps, wait | R, period |
| Character, map, journal, guide | I, M, J, H |
| Menu, sound, restart | P |
| Release mouse or close panel | Escape |

Press **H** to assign either mouse button to any quick slot and adjust sensitivity. These settings persist across runs in the same browser. Menus release the cursor and closing them restores mouse look if it was active. When a browser blocks pointer lock, the mouse still turns the camera within the window. Touch controls offer drag-to-look, turn buttons, stepping, attack, interaction and quick slots.

**Character view.** Open **I** and drag the figure to see the back of your armor. The model wears your equipped weapon and armor. Equipping or removing gear takes one turn, and the sheet stays open unless you take damage. Scroll down for three third-person distances and up to return to first person. **V** toggles between first person and the last third-person distance. Hold the right mouse button to inspect your surroundings without turning your character. A quick right-click still activates its assigned slot. Zooming and orbiting cost no turns. The browser remembers your choice. The camera moves closer near walls and uses first person when space is too tight, while opening chests and during climbs.

**Hotbar.** Press **I** and drag a backpack item onto the numbered row, or select the item and tap the slot. Dropping a weapon on 1 equips it for one turn. Assigning a scroll, wand, flask or food to 2–5 is free. The spellbook sits above the hotbar. Lightning bolt is available from the start. Read the Codex of frost to learn Frost nova, then drag Lightning bolt onto 2 and Frost nova onto 3 to keep both available. On touchscreens, select a spell and tap the desired slot. Assignments persist with your save. The slot 2 selector is still available. Press the number, click the belt or use the bound mouse button. A count with × shows uses left. A spell shows mana cost. Missing a target keeps your item. When you use, drop or sell the last one, its slots return to their defaults. Reset restores all shortcuts.

**Listening in the dark.** Stereo headphones help you locate creatures beside and behind you. Turn to follow the sound. Armor clanks, spiders skitter, bats beat their wings and the ash hound pads along with a faint collar chime. Walls and shut doors muffle movement and calls. When a group advances, the mix favors nearby threats and enemies approaching from behind. Movement sounds follow turns. The wind, torch crackle and distant sounds of each floor continue while you stand still.

**Sound settings.** Choose **Sound** from the title screen or press **P** and choose **Sound** during a run. Adjust the master volume or use the nine individual sliders. **Music** controls the original score independently of **Ambience**. Each environment has its own instruments and melody, and tracks crossfade on the way between floors. Try lowering **Your steps** and **Ambience** to hear **Creature steps** more clearly. Each play button previews a category without spending a turn. **Mute all** keeps your mix, and **Reset** restores all sliders to 100%. Levels and mute are saved in this browser across runs.

**Combat cues.** Watch for a raised sword, a crouch before a bite, or a flier banking into a dive. A landed swing catches briefly as sparks fly and the creature recoils. Fast enemies can strike twice in one turn. These animations cost no extra turns.

**First encounter.** Step forward once, then strike the goblin until it falls. The entrance has gold to your right. The Glass saber is still a possible loot drop and the Hexblade’s starting weapon. Try ranged attacks before a fast enemy closes the gap.

**Travel.** Lanterns mark shafts with wooden or rope ladders. Stand on the opening or face it from the next tile and press **E**. The entire climb takes one turn.

**Dodge.** Salt revenants, forge automatons, rime moths and ash oracles can mark your tile. A glow and a warning signal that the shot arrives on the next turn. Move to a different tile, kill the foe or freeze it to interrupt. A jump in place leaves you exposed. Looking around or changing hotbar assignments is free.

**Learning spells.** Each newly generated floor has one codex in a room or a chest. Traders often stock a different one. Select **Read** in the backpack to learn the spell, gain two maximum mana and refill your mana. Watch the pages turn and the spell’s glowing symbol lift from the book. Reading takes one turn. Spare copies can be sold. Drag a learned spell onto slots 2–5. The Polar lens reduces all spell costs by one.

| Spell | Source | Base mana | Effect |
| --- | --- | ---: | --- |
| Lightning bolt | Starting spell | 4 | Strike one foe within six tiles. |
| Fireball | Codex of embers | 8 | Strike within six tiles and deal half damage to foes adjacent to the target. |
| Healing | Codex of life | 7 | Restore up to 10 HP. |
| Frost nova | Codex of frost, depth 2 onward | 7 | Freeze nearby foes for three turns. |
| Teleport | Codex of rifts, depth 3 onward | 6 | Blink up to five tiles forward, skipping enemies and traps. Walls and shut doors stop the blink. |

**Recovery.** A level gain restores up to five health and three mana per new character level. Hexblades recover five mana per level. Save a flask for longer fights. Altars still heal fully.

**Creatures.** Listen for the direction of growls, clicking and armor. Idle calls and motion cost no turns. The view dips slightly when facing a newt, spider or scorpion up close and eases off when you look up or down. The central room on each newly generated floor has a resident unique to that depth.

| Depth | Environment | Resident |
| --- | --- | --- |
| 1 | The Undercroft, with oak casks and garrison banners | Vault bat |
| 2 | Salt Catacombs, with shelves of skulls and salt veins | Salt revenant |
| 3 | The Black Forge, with glowing grilles and iron pipes | Forge automaton, resistant to physical damage |
| 4 | Frost Chapel, with blue glass, icicles and snow | Rime moth, vulnerable to embers |
| 5 | Drowned Abbey, with shallow water and hanging vines | Lantern maw, vulnerable to lightning |
| 6 | Cinder Pits, with fractured basalt and rising sparks | Brimstone scorpion, whose sting can poison you |
| 7 | The Pale Court, with marble floors and gilded mirrors | Ivory masquer, who steals gold you can recover on defeat |
| 8 on Veteran and Nightmare | Spore Gardens, with luminous mushroom clusters | Spore bloater, whose burst poisons its target |
| 9 on Veteran and Nightmare | Clockwork Vault, with brass gears and engraved dials | Brass sentinel, an owl that fires a sun lance |
| 10 on Nightmare | Amber Hive, with honeycomb walls and dripping wax | Amber hornet, a swift venomous flier |
| 11 on Nightmare | Starless Sea, with constellations and blue crystal spires | Abyssal ray, whose void pulse drains mana |
| 8 / 10 / 12 | Throne of Ash, with obsidian spires and burning crowns | Ash oracle, whose attacks drain mana |

**Ash hound.** The dungeon seed determines whether and where you meet the hound. Each floor from 3 through the throne room has a 25% chance until the first success. There is at most one encounter and some seeds have none. Bring bread or newt meat and press **E** to recruit it. For a test run, seed 16 puts the hound in the northwest of the Black Forge.

The first time you feed the hound, a scroll explains its orders. Choose **Give orders** or open **I** to set the hound to **Defensive** (recent attackers) or **Aggressive** (nearby foes). Changing orders is free. It wanders up to two tiles away while idle. It watches nearby enemies even on Defensive and turns to face its target when fighting. In combat it helps with a bite worth 2–4 damage at most once every two turns. Monsters still pursue you. The hound has no health bar and needs no care. Packing or releasing it takes a turn. It weighs zero and cannot attack while carried.

**Lantern trader.** Press **E** next to the trader. Choose **Buy** or **Sell**. Hover over an offer or focus it with Tab to preview the gold and weight change. Select an item to inspect it, then confirm the listed price to trade one item for one turn. Cancel or press Escape to go back for free. The amber diamond marks a specialty that does not appear in that floor’s original room loot. Traders also stock food, both flasks and a sanctuary scroll. The rest of their stock depends on the depth and seed. Unequip gear to sell it. The crown and the hound stay with you. A pearl is worth 15 gold.

**Time.** Looking and browsing are free. Hold **W** to walk continuously. Third person shows alternating footfalls, side steps, weapon-specific swings and thrusts, spell gestures and the flask or meal in your free hand. Each tile still costs a turn. Movement, item use, trade and attacks give monsters time to act. Level-one carry limits are 43 for the Warden, 37 for the Hexblade and 49 for the Reaver. Each level adds one. Enemies act more often if you exceed your limit. The amber bread meter beneath mana shows hunger out of 350. At 40 or less, health regeneration stops. At zero, starvation costs one health each turn. Newt meat and bread restore hunger.

**Loot.** Face a chest and press **E** once. The latch releases, the lid opens and you collect the item in one turn. Open **I** to inspect a model, its weight and its effect. Weapon and body armor comparisons are relative to what you have equipped. A bonus on a ring adds melee damage. A bonus on a necklace restores that much extra mana every fourth turn. Picked-up weapons equip automatically. Purchases go in the pack. Use **Zap** for a one-use magical attack. Missing a target costs nothing.

Each newly generated depth has four signature finds. Three appear in rooms or chests and one is reserved for that floor’s trader. The longer routes mix earlier equipment into new sets. Saved levels retain their original items and unsold stock.

| Depth | Weapon | Armor | Ring | Magic |
| --- | --- | --- | --- | --- |
| 1 | Thief’s needle | Wayfarer coat | Coinkeeper | Seal of winds |
| 2 | Viper fang | Saltweave | Briar band | Grave bell |
| 3 | Kiln breaker | Boiler plate | Iron oath | Lodestone |
| 4 | Winter star | Rime mantle | Polar lens | Glacier spike |
| 5 | Tide fork | Pearl scales | Ebb ring | Storm coil |
| 6 | Cinder cleaver | Basalt cuirass | Ring of embers | Phoenix heart |
| 7 | Courtier’s foil | Masquerade | Watcher’s eye | Pale mirror |
| Spore Gardens | Viper fang | Masquerade | Briar band | Pale mirror |
| Clockwork Vault | Kiln breaker | Boiler plate | Iron oath | Storm coil |
| Amber Hive | Courtier’s foil | Rime mantle | Ring of embers | Seal of winds |
| Starless Sea | Tide fork | Pearl scales | Polar lens | Glacier spike |
| Throne of Ash | Dusk sickle | Eclipse harness | King’s pyre | Void star |

**Curses and blessings.** A cursed item can bind to its slot. A sanctuary scroll or altar removes the curse. Altars also improve your equipped weapon. The smoky vial has one effect per seed. Learn its identity by drinking one.

## Development

| Command | Result |
| --- | --- |
| `npm run dev` | Local Vite server |
| `npm test` | Engine, reachability and campaign tests |
| `npm run build` | Static site in `dist/` with relative URLs |
| `npm run preview` | Preview the static build |
| `npm run standalone` | Single offline HTML file in `play/` |
| `npm run smoke` | Rebuilds both versions and tests them in headless Edge. Saves screenshots including a twelve-floor comparison in `test-output/depths.jpg`, plus rendered `sound-check.wav`, `creature-calls.wav`, stereo `approach.wav` and `dungeon-rooms.wav` previews under `test-output/`. |

The campaign simulation knows the map and uses the same action interface as the player. It tests 40 seeds per class. Its outcomes are useful for regression testing. Human play can differ considerably.

- `src/game.js` contains the serializable rules, procedural floors, visibility and monster decisions.
- `src/view.js` translates events into scene changes and animations. The render loop interpolates movement without advancing turns.
- `src/art.js`, `src/themes.js`, `src/landmarks.js`, `src/locals.js`, `src/creatures.js`, `src/motion.js`, `src/models.js`, `src/relics.js`, `src/shaft.js`, `src/magic.js`, `src/dungeon.js`, `src/icons.js` and `src/audio.js` generate the textures, meshes, sprites, interface art and sound. No outside art, font or audio files are required.
- `src/main.js`, `src/ui.js` and `src/style.css` handle input, the HUD, menus and browser storage.

## Hosting

The [GitHub Pages workflow](.github/workflows/pages.yml) runs the tests, builds the game and publishes `dist/` to [GitHub Pages](https://nan3333.github.io/nethackfps2/) on each push to `main`. You can also run it manually from the Actions tab.
