// Regression: every shipped lesson must pass the publishing rules, otherwise seed() silently leaves it unpublished and the
// learner sees a hole in the track. (Sixteen lessons were found unpublished this way before this test existed.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanLesson, lessonProblems } from '../learn.js';
import cyber from '../content/cyber-basics.js';
import py from '../content/python-core.js';
import web from '../content/web-dev.js';
import ai from '../content/ai-basics.js';
import cloud from '../content/cloud-basics.js';
import { SPECIALTY_TRACKS } from '../content/specialty-tracks.js';

test('every shipped lesson satisfies the publishing rules', () => {
  for (const pack of [cyber, py, web, ai, cloud, ...SPECIALTY_TRACKS]) for (const l of pack.lessons) {
    assert.deepEqual(lessonProblems(cleanLesson(l, pack.track.id)), [], `${pack.track.id}/${l.id}`);
  }
});
