# langoClass

- Before writing or generating an autoclass lesson, or changing the autoclass page or the students'
  join page, read `docs/autoclass-lesson-rules.md`. The rules come from the 60 to 80 year old
  learners the lessons are for; `lessonWarnings()` (lib/autoclass-script.mjs) checks the ones a
  script can break.
- For every generated autoclass course, follow the course generation rules in that document.
  Start with a topic-specific plan for music, sound effects, scene flow, animation, visuals, buttons
  and Tommy's shot per scene (full body, bust, or off screen) before writing the lesson scripts.
- Autoclass lessons play from their saved JSON script (the live player); lesson videos are no longer
  rendered. Lessons live in D1: a lesson changed in `autoclass-video/lessons/` must be saved to the
  site to take effect.
- Deploys, saving lessons to the live site and merges are done only on the user's explicit yes.
- Deploy with `npm run cf:deploy` (scripts/deploy.mjs), not a bare `wrangler deploy`: it builds the
  React Native web apps first (public/host-next, public/join-next are not in git) and stops on
  uncommitted tracked changes. `npm run cf:check` is the dry run.
