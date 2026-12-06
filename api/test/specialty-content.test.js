import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanLesson, cleanTrack, lessonProblems } from '../learn.js';
import { SPECIALTY_TRACKS } from '../content/specialty-tracks.js';
import { ADVANCED_SPECIALTY_TRACKS } from '../content/advanced-specialty-tracks.js';

const courses = [...SPECIALTY_TRACKS, ...ADVANCED_SPECIALTY_TRACKS];

test('all bundled specialty tracks have valid units and unique lesson IDs', () => {
  const trackIds = new Set();
  const lessonIds = new Set();
  for (const course of courses) {
    assert.ok(course.track?.id, 'track id is required');
    assert.ok(!trackIds.has(course.track.id), `duplicate track: ${course.track.id}`);
    trackIds.add(course.track.id);
    const track = cleanTrack(course.track);
    assert.ok(track.title.length >= 3, `missing title: ${course.track.id}`);
    assert.ok(track.units.length >= 2, `track needs multiple units: ${course.track.id}`);
    for (const lesson of course.lessons) {
      assert.ok(!lessonIds.has(lesson.id), `duplicate lesson: ${lesson.id}`);
      lessonIds.add(lesson.id);
      const clean = cleanLesson(lesson, track.id);
      assert.deepEqual(lessonProblems(clean), [], `lesson failed publication checks: ${lesson.id}`);
      assert.ok(clean.quiz.length >= 4, `quiz too short: ${lesson.id}`);
      assert.ok(clean.sections.length >= 3, `explanation too short: ${lesson.id}`);
      assert.ok(clean.lab?.steps.length >= 2, `missing simulated practice: ${lesson.id}`);
    }
    const unitLessonIds = new Set(track.units.flatMap((u) => u.lessons));
    for (const lesson of course.lessons) assert.ok(unitLessonIds.has(lesson.id), `lesson not attached to unit: ${lesson.id}`);
  }
});

test('premium practice is marked on selected advanced lessons only', () => {
  const all = courses.flatMap((c) => c.lessons);
  assert.ok(all.some((l) => l.labPremium), 'expected premium labs');
  assert.ok(all.some((l) => !l.labPremium), 'expected free labs');
  for (const l of all) {
    if (l.labPremium) assert.ok(l.lab, `premium flag without lab: ${l.id}`);
  }
});
