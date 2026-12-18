# Audio production

The game ships 204 locally mastered MP3 files in `src/samples/`. The bank combines selected ElevenLabs pilot recordings with the full production pass. It contains 174 short effects, 13 ambience loops and 17 instrumental tracks. The offline HTML embeds the same bank as the web game. Neither edition needs a service connection or an API key to play the audio.

## What to listen for

| Situation | Audio |
| --- | --- |
| Title and exploration | The title and each of the 12 dungeon environments have their own score and room loop. Use the separate Music and Ambience sliders to hear them in isolation. |
| Cinder King | A martial string figure marks phase one. A brass swell introduces a more aggressive score on enrage. The four royal attacks each have a distinct sound. |
| Escape and homecoming | The chase uses one continuous track. Its playback rate follows the escape tempo from 128 to 172 BPM, raising pitch as the player climbs. A separate track plays in town. |
| Approaching enemies | Creature movement and calls share the dungeon’s positional filtering. The active hound gives one low growl when it first sees danger within four tiles. The warning resets after danger clears. |
| Movement | Five variations combine a leather sole with a hard heel strike on smooth stone. A softer splash accompanies steps in the Drowned Abbey. Rolls combine body weight, leather and shifting armor. |
| Magic | Lightning bolt uses four short arcs with low frequencies filtered out. Storm carries the heavier thunder. Other spells and offensive relics have individual cues. |
| Combat | Light thrusts, blade swings, heavy cuts and bow releases draw from separate groups. Armor, chitin, flesh, teeth and arrows have different impacts. |

## Music

A low string phrase recurs throughout the descent. In the Undercroft it leaves long silences and open fifths. The Black Forge answers with ringing metal, the Frost Chapel with glass and the Drowned Abbey with a choral swell. Closer to the throne, the strings lean into semitones and tritones. Short repeated notes creep into the Pale Court, Spore Gardens and Amber Hive. Low brass in the Starless Sea gives way to a choir and paired drum strokes in the Throne of Ash.

The Cinder King enters over a measured drum pattern. Enrage crowds the spaces between hits with faster string strokes and drum fills. During the escape, a running string line jumps an octave every fourth bar. The game speeds up the entire recording as the player climbs.

| Recording | Tempo at native speed | Beats per loop |
| --- | ---: | ---: |
| Cinder King | 100 BPM | 64 |
| Enrage | 128 BPM | 90 |
| Escape | 148 BPM | 96 |

The additional instruments and their reflections are mixed into the stereo masters. When replacing a combat track, check the beat across the loop point and audition the attack warnings with the music playing. Check the escape at both ends of the climb.

## The descent

Each room combines a stereo recording, a low drone and occasional sounds that move across the room. The drone beats faster and grows more dissonant toward the throne. The extra floors in Veteran and Nightmare come before the Throne of Ash, which always uses the final sound profile.

| Environment | Listen for |
| --- | --- |
| Undercroft | Condensation and drafts moving under stone arches |
| Salt Catacombs | Falling grit and a hollow resonance in the rock |
| Black Forge | A cooling anvil and vents releasing steam |
| Frost Chapel | Ice straining, cracking and ringing out |
| Drowned Abbey | A submerged bell behind the water |
| Cinder Pits | Shifting coals and gas escaping under pressure |
| Pale Court | Voices drifting out of tune |
| Spore Gardens | Wet sacs swelling and releasing spores |
| Clockwork Vault | A heavy gear winding down beneath the ticking |
| Amber Hive | A swarm humming through the walls |
| Starless Sea | A submerged call and a distant answer |
| Throne of Ash | A cracked funeral bell and a low, beating aftertone |

## Recording and playback

`src/recordings.js` groups numbered takes such as `boot-2.mp3` with their base sound. It excludes the most recent take on the next play when another take is ready. It loads the short effects in batches and keeps only the current score and ambience decoded. A playing source retains its audio during a crossfade. The first user interaction enables sound. If decoding fails, Web Audio synthesis remains available.

Short effects are mono for spatial playback. They are trimmed and balanced against the loudest 105 ms of each recording, with softer peaks above the target. Music and room beds use stereo, longer-term level matching and crossfaded loop boundaries. Web Audio adds detail during playback. The room recording, synthesized details and their reflections all follow the Ambience slider.

`src/audio.js` sets relative levels, limits simultaneous sounds per category and temporarily lowers the background during warnings and large actions. Movement cues favour the closest threats and those behind the player. Simultaneous deaths are staggered. Settings apply to dry and reverberant sound together. The recorded score bypasses the room reverb.

## Verification

Run `npm test` for coverage, alternate takes, the hound warning, track changes and chase speed. Run `npm run smoke` to exercise the browser mixer and render `test-output/sample-encounter.wav`. The render includes the hound, door, newt, dodge, wings, weapons, spells, chest and boss phase change. The other WAV previews exercise the synthesized fallback. Tests use offline rendering and simulated pointer lock.

The production sources used ElevenLabs Sound Effects and Eleven Music, with the final long-form tracks generated using Music v2.5. The game only includes the mastered audio. Keep credentials and generation logs out of the build.
