# Rover Lab: Build Spec

## 1. Goal
A daily practice companion for a 10-year-old (Aadhi) preparing for SCAT-style testing and building toward Johns Hopkins CTY-level work. He needs more repetition than most kids, so the app must make daily practice something he *wants* to come back to. Engagement is the primary problem. Content quality is secondary but real.

## 2. Product Concept
The child builds and upgrades a personal rover (robot) that explores a story world. The rover only progresses when he practices. Every session ends on a small cliffhanger so he has a reason to return tomorrow.

Principles:
- Pull, not push: the story and the rover are the reward. No nagging.
- Reward effort and consistency, never speed.
- Mastery-based: progress is gated on demonstrated skill, not time spent.
- Sessions are short and finite. The app ends the session; it never invites endless play.

## 2a. LEGO Build Track (physical + digital bridge)
Aadhi loves LEGO, so the rover exists in both worlds: a digital rover in the app and a physical rover he builds with bricks.

- **Weekly build:** one LEGO build per week (weekend), tied to the current story chapter. The app shows a "Mission Build" card with a goal (e.g., "Build a rover that can cross a bumpy surface") and a few design constraints, not step-by-step instructions, so he has to think and iterate.
- **Hardware path (parent decision):** start with plain bricks he already owns (Technic pieces if available). When he is ready, add a programmable LEGO education kit (the SPIKE line: Essential or Prime, check current availability and age fit before buying). Do not buy hardware before he has completed 2 weeks of the pilot.
- **Build log:** after each build he takes a photo (stored locally) and answers 3 prompts: what I built, what went wrong, what I would change. Voice or typed. The AI gives one specific, kind tip on his reasoning, same rules as explain-back.
- **Link to progress:** a completed build log unlocks a rover part in the app (a physical build earns a matching digital upgrade). Never gate the daily streak on the physical build.
- **Optional programming step (later):** once he has a programmable kit, add block-coding challenges in the app that mirror what the physical robot does, so the build challenge in the daily session and the real robot reinforce each other.
- **Parent card:** each build gets a one-line dinner prompt ("What was the hardest part of the build?").

## 2b. Reading-Driven Story
He reads a lot, so reading is the engine of the story, not a side feature.

- Each chapter is a short illustrated text (300-500 words, age-appropriate vocabulary with a few stretch words) that he reads himself. Unlocked by practice, ends on a hook.
- **Reading comprehension is built into the story:** after a chapter, 2-3 questions (inference, vocabulary in context, main idea) feed the verbal-reasoning skill tree. Questions appear as "mission checks," not a test.
- **Choice points:** at the end of some chapters he picks between two paths (e.g., explore the cave or the canyon). Choices change the next chapter and the rover parts he needs, which gives ownership.
- **Reading difficulty adapts:** chapter text complexity steps up as his verbal mastery grows.
- **Link to real books:** the weekly summary suggests 2-3 real books matched to his current story theme and reading level. Parent can mark books he finished; finishing a real book earns a rover cosmetic. (Reward finishing, never page count or speed.)
- Chapters are written once by AI, then validated for age-appropriateness and consistency, and stored in a local JSON so the story is stable between sessions.

## 2c. Drone Track (scout drone: physical + digital bridge)
In the story, the rover gets a companion **scout drone** that flies ahead to map canyons and caves. This is a nod to NASA's real Ingenuity helicopter, which flew on Mars from 2021 to 2024. It is a second hands-on track, running alongside the LEGO track, not replacing it.

**Why not a flying LEGO drone:** bricks are too heavy for small motors to lift, and a LEGO frame comes apart on the first crash. LEGO stays in the drone track for ground-based design work only.

**Staged hardware path (parent decision, same gate as 2a: nothing is bought before 2 weeks of the pilot are done):**
1. **Stage 0, make at home (free):** paper and cardboard rotor experiments, such as paper helicopters (whirlybirds) with different blade lengths and angles, timed drops, and a LEGO "drone design" with a balanced frame and the center of gravity marked. This teaches why drones fly, at no cost and with no risk.
2. **Stage 1, learn to fly:** a cheap indoor mini drone with full prop guards, under 250 g, so crashes are harmless. Many toy-grade models cost roughly $20-50. Fly indoors only, with an adult nearby. Goal: hover, land on a target, and fly a square.
3. **Stage 2, program it:** a classroom-style programmable drone that uses block coding (Scratch-like) and later Python, such as CoDrone EDU or a Tello-class drone. Check current availability, price and age fit before buying. The app's drone challenges then mirror real flights.
4. **Stage 3, optional and much later:** a snap-together frame kit (no soldering) to assemble with a parent. Building one from raw motors, ESCs (motor controllers) and LiPo batteries is **out of scope**: it needs soldering, flight-controller tuning and LiPo fire safety, which is too much for a starter project.

**In the app:**
- **Drone build card (weekend):** the drone track alternates weeks with the LEGO rover build, so it never adds a second weekend project. Its goals match the stage: "Make a paper rotor that falls slowest from 2 m", "Land on the X three times in a row", "Program a square flight".
- **Flight log:** the same 3 prompts as the build log (what I tried, what went wrong, what I would change), plus a photo stored locally. One kind, specific tip, under explain-back rules.
- **Digital drone challenges (with M3 build challenges):** a top-down grid like the rover puzzle, plus altitude (up and down) and limited battery. A later variant scans an area of the map before the rover enters it.
- **Rewards:** a finished flight log unlocks scout drone parts (rotors, camera, longer battery). Never gate the daily streak on it.
- **Parent card:** one dinner prompt per flight ("Why do you think the drone drifted?").

**Safety:**
- Prop guards always, indoors only for Stages 1-2, an adult present, and batteries charged only under adult supervision, never overnight.
- Outdoor flying is a separate, later parent decision and must follow local drone rules. In the US, for example, recreational flyers need the free FAA TRUST certificate.

**Engagement test:** the same rule as robotics. If he is not engaged with the drone after 3 weeks of Stage 0-1, drop the paid hardware and keep the paper experiments and the in-app drone puzzles.

## 3. Platform and Stack
- Progressive Web App (installable on tablet and phone), React + TypeScript + Vite.
- Local-first: IndexedDB for all state, with an export/import JSON backup.
- Thin backend proxy (e.g., Cloudflare Worker or small Node service) for AI calls. The API key must never ship in the client.
- AI: Claude API via the proxy, used for (a) generating practice items, (b) evaluating explain-back answers, (c) weekly parent summary. Use structured JSON outputs and validate with a schema.
- Optional later: sync across devices.

## 4. Daily Session Flow (target 20-25 minutes, hard cap 30)
1. **Mission briefing (1 min).** Short story beat. Rover status shown. Today's quest announced.
2. **Skill drill (8-10 min).** 3 blocks of 4-6 items each. Subjects: math reasoning, verbal reasoning, reading comprehension (SCAT-style). Adaptive difficulty (see section 5).
3. **Build challenge (6-8 min).** One hands-on logic/robotics puzzle: sequence a rover's commands to clear an obstacle course, fix buggy code blocks, or simple circuit/mechanism reasoning. Visual, drag-and-drop, no typing required.
4. **Explain-back (3 min).** The app picks one item he got right and one he got wrong, and asks him to explain his reasoning in his own words (voice via Web Speech API, typed fallback). AI scores for clarity and reasoning, gives one kind, specific tip. Never shows a numeric score to the child; show stars for effort and clarity.
5. **Upgrade and cliffhanger (2 min).** Rover earns a part. Story beat ends on a hook for tomorrow. Streak updates. Session closes with "see you tomorrow."

**Short mode (10 min):** For busy days (e.g., soccer). One drill block plus one build challenge plus a 30-second explain-back. Counts fully toward the streak.

## 5. Adaptive Engine
- Skill tree with tagged sub-skills (e.g., fractions, ratios, analogies, inference, vocabulary in context, patterns/sequences).
- Per sub-skill mastery score 0-100 using a simple Elo-style update per item, with item difficulty 1-10.
- Target ~75% success rate: raise difficulty after 3 correct in a row, lower after 2 misses.
- Spaced repetition (Leitner boxes): missed items return after 1 day, 3 days, 7 days, 14 days.
- Error log: store every miss with sub-skill tag, his explanation, and the correct reasoning.
- Content sourcing: (a) AI-generated items validated by a second AI pass plus deterministic answer checking for math, (b) a hand-editable JSON bank the parent can add to. Flag any generated item whose answer cannot be verified and drop it.

## 6. Engagement Mechanics
- **Rover customization:** he names the rover, picks colors and parts. Ownership drives return.
- **Parts and upgrades:** unlocked by mastery milestones and consistency, not speed.
- **Streak:** visible flame counter, with 2 "freeze" tokens earned per week so one missed day does not destroy motivation.
- **Daily quest + weekly boss:** weekly "boss" challenge mixes the week's weakest skills. Beating it unlocks a major rover upgrade and a new story chapter.
- **Story chapters:** 8-12 chapters at launch (rover exploring Mars/ocean/caves), each with 5-7 beats. Write in a tone a 10-year-old finds exciting, not babyish.
- **Surprise element:** 1 in 5 sessions includes a bonus "discovery" (a fun fact or mini-puzzle).
- **No leaderboards, no loot boxes, no ads, no in-app purchases, no dark patterns.**

## 7. Parent Dashboard (PIN-protected)
- Weekly view: sessions completed, minutes, streak, mastery by sub-skill (simple bars), top 3 weak areas, top 3 improving areas.
- AI-written weekly summary (5 sentences max, plain language) with one suggested 5-minute parent conversation prompt.
- Controls: session length, short-mode days, subject weighting (e.g., more SCAT verbal), add custom items, export data.
- A 2-minute "parent check-in" card shown after each session: what he explained today, one thing to ask him at dinner.

## 8. Safety and Privacy
- No free-form chat between the child and the AI. All AI interactions are scoped (explain-back evaluation only) with a strict system prompt and output schema.
- No personal data leaves the device except the minimal item/explanation text sent for AI evaluation. No accounts, no email, no analytics trackers.
- Content filter on AI outputs; fallback to canned encouragement if validation fails.
- Be mindful of COPPA if this is ever distributed beyond the family.

## 9. Design Direction
- Bold, playful but not childish. Dark sci-fi workshop palette with bright accent colors.
- Large touch targets, minimal text per screen, smooth animations for rewards.
- The rover is always visible and reacts to his progress (idle animations, upgrades appear visually).
- Sound on by default with a mute toggle; short, satisfying effects.

## 10. Milestones
1. **M1: Skeleton.** Session flow, rover screen, local storage, 50 hand-written items, streak, and the first 2 story chapters with mission-check questions (reading is the hook, so it ships in M1). *(Done.)*
2. **M2: Adaptive engine.** Skill tree, mastery scoring, spaced repetition, error log.
3. **M3: Build challenges.** 3 puzzle types, 20 levels. Drone grid puzzles (2c) are added as an extra puzzle type here.
4. **M4: AI layer.** Proxy, item generation with validation, explain-back evaluation.
5. **M5: Story + rewards.** 8 chapters, parts, weekly boss. *(Mars Season 1's 8 chapters were written early, before M2; the weekly boss and more parts remain.)* The scout drone joins the story here, with its parts and the drone build and flight-log cards.
6. **M6: Parent dashboard + weekly summary.**
7. **M7: Polish + pilot.** Two weeks of real use, then adjust.

## 11. Acceptance Criteria
- A full session completes in under 30 minutes and ends decisively.
- Missed items demonstrably reappear on the spaced schedule.
- Explain-back returns valid structured feedback within 5 seconds, or degrades gracefully.
- Parent dashboard accurately reflects the last 7 days of data.
- App works offline for everything except AI features.
- Primary success metric: **he opens it unprompted on at least 5 of 7 days after two weeks.** If not, fix the story and rewards before adding any content.

## 12. Open Questions for the Parent
- Resolved: he loves reading and LEGO, and is unsure about robotics itself. The story core is a LEGO-style rover told through chapters he reads. Treat robotics as something to test, not assume: if he does not engage with the physical builds after 3 weeks, drop the programmable kit idea and keep the brick-building and reading tracks.
- Resolved: daily device is an iPad. Weakest SCAT sections are unknown, so subjects are split evenly for now. The story world is Mars.
- Resolved: the drone is added as a staged track (2c): paper experiments, then a guarded mini drone, then a programmable drone. It has no flying LEGO and no from-scratch build.
- Resolved: a room is available for indoor flying (Stages 1-2). Keep it clear of fragile items and people while flying, and keep prop guards on.
