import test from 'node:test';
import assert from 'node:assert/strict';
import { SPECS } from '../content/specializations.js';
import cyber from '../content/cyber-basics.js';
import py from '../content/python-core.js';
import web from '../content/web-dev.js';
import ai from '../content/ai-basics.js';
import cloud from '../content/cloud-basics.js';
import { SPECIALTY_TRACKS } from '../content/specialty-tracks.js';
import { ADVANCED_CURRICULUM } from '../content/advanced-curriculum.js';
import { REMAINING_CURRICULA } from '../content/remaining-curricula.js';
import { DEEPENED_CURRICULA } from '../content/deepened-curricula.js';
import { MASTERY_CURRICULA } from '../content/mastery-curricula.js';
import { cleanLesson, cleanTrack, lessonProblems } from '../learn.js';

const BASE_TRACKS = [cyber, py, web, ai, cloud, ...SPECIALTY_TRACKS, ...ADVANCED_CURRICULUM, ...REMAINING_CURRICULA];

test('every catalog specialization receives one additive deepening unit', () => {
  assert.equal(DEEPENED_CURRICULA.length, SPECS.length);
  assert.deepEqual(new Set(DEEPENED_CURRICULA.map((x) => x.specId)), new Set(SPECS.map((x) => x.id)));
  assert.equal(new Set(DEEPENED_CURRICULA.map((x) => x.track.id)).size, SPECS.length);

  const baseTrackIds = new Set(BASE_TRACKS.map((x) => x.track.id));
  for (const pack of DEEPENED_CURRICULA) {
    assert.ok(baseTrackIds.has(pack.track.id), pack.specId + ': base track is missing');
    const track = cleanTrack(pack.track);
    assert.equal(track.units.length, 1, pack.specId);
    assert.equal(track.units[0].lessons.length, 2, pack.specId);
    assert.ok(track.units[0].id.length >= 2, pack.specId);
    assert.equal(pack.lessons.length, 2, pack.specId);
    assert.deepEqual(new Set(track.units[0].lessons), new Set(pack.lessons.map((lesson) => lesson.id)), pack.specId);

    for (const [index, lesson] of pack.lessons.entries()) {
      const cleaned = cleanLesson(lesson, pack.track.id);
      assert.deepEqual(lessonProblems(cleaned), [], pack.specId + '/' + lesson.id);
      assert.ok(cleaned.sections.length >= 3, lesson.id);
      assert.ok(cleaned.quiz.length >= 5, lesson.id);
      assert.ok(cleaned.lab && cleaned.lab.steps.length >= 3, lesson.id);
      assert.ok(cleaned.terms.length >= 3, lesson.id);
      if (index === 0) assert.equal(cleaned.contentPremium, false, lesson.id);
      if (index === 1) {
        assert.equal(cleaned.level, 'advanced', lesson.id);
        assert.equal(cleaned.contentPremium, true, lesson.id);
        assert.equal(cleaned.labPremium, true, lesson.id);
      }
    }
  }
});

test('new deepening units do not collide with any existing unit ID', () => {
  const existingUnitIds = new Set(BASE_TRACKS.flatMap((pack) => pack.track.units.map((unit) => unit.id)));
  const newUnitIds = DEEPENED_CURRICULA.map((pack) => pack.track.units[0].id);
  assert.equal(new Set(newUnitIds).size, newUnitIds.length);
  for (const id of newUnitIds) assert.ok(!existingUnitIds.has(id), id);
});

test('new lesson IDs do not collide with existing bundled lessons', () => {
  const existingLessonIds = new Set(BASE_TRACKS.flatMap((pack) => pack.lessons.map((lesson) => lesson.id)));
  const newLessonIds = DEEPENED_CURRICULA.flatMap((pack) => pack.lessons.map((lesson) => lesson.id));
  assert.equal(new Set(newLessonIds).size, newLessonIds.length);
  for (const id of newLessonIds) assert.ok(!existingLessonIds.has(id), id);
});


test('every existing specialization receives specialist and professional mastery levels', () => {
  assert.equal(MASTERY_CURRICULA.length, SPECS.length);
  assert.deepEqual(new Set(MASTERY_CURRICULA.map((x) => x.specId)), new Set(SPECS.map((x) => x.id)));
  const existingIds = new Set(BASE_TRACKS.flatMap((pack) => pack.lessons.map((lesson) => lesson.id)));
  const existingUnitIds = new Set(BASE_TRACKS.flatMap((pack) => pack.track.units.map((unit) => unit.id)));
  const newIds = MASTERY_CURRICULA.flatMap((pack) => pack.lessons.map((lesson) => lesson.id));
  const newUnitIds = MASTERY_CURRICULA.flatMap((pack) => pack.track.units.map((unit) => unit.id));
  assert.equal(new Set(newIds).size, newIds.length);
  assert.equal(new Set(newUnitIds).size, newUnitIds.length);
  for (const pack of MASTERY_CURRICULA) {
    assert.ok(BASE_TRACKS.some((base) => base.track.id === pack.track.id), pack.specId);
    assert.equal(pack.track.level, 'master');
    assert.equal(pack.track.units.length, 2);
    assert.equal(pack.lessons.length, 2);
    assert.deepEqual(pack.track.units.map((unit) => unit.lessons[0]), pack.lessons.map((lesson) => lesson.id));
    for (const [index, raw] of pack.lessons.entries()) {
      const lesson = cleanLesson(raw, pack.track.id);
      assert.equal(lesson.level, index === 0 ? 'specialist' : 'master');
      assert.deepEqual(lessonProblems(lesson), [], pack.specId + '/' + lesson.id);
      assert.ok(lesson.sections.length >= 3);
      assert.ok(lesson.quiz.length >= 5);
      assert.ok(lesson.lab && lesson.lab.steps.length >= 3);
      assert.ok(lesson.terms.length >= 3);
      assert.ok(!existingIds.has(lesson.id), lesson.id);
    }
  }
  for (const id of newUnitIds) assert.ok(!existingUnitIds.has(id), id);
});
