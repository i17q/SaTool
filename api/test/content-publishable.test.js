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
import { SPECIALTY_TRACKS, appliedWorkshop } from '../content/specialty-tracks.js';
import { ADVANCED_CURRICULUM } from '../content/advanced-curriculum.js';
import { REMAINING_CURRICULA } from '../content/remaining-curricula.js';
import { DEEPENED_CURRICULA } from '../content/deepened-curricula.js';
import { PROFESSIONAL_CURRICULA } from '../content/professional-curricula.js';

test('every shipped lesson satisfies the publishing rules', () => {
  for (const pack of [cyber, py, web, ai, cloud, ...SPECIALTY_TRACKS, ...ADVANCED_CURRICULUM, ...REMAINING_CURRICULA, ...DEEPENED_CURRICULA]) for (const l of pack.lessons) {
    assert.deepEqual(lessonProblems(cleanLesson(l, pack.track.id)), [], `${pack.track.id}/${l.id}`);
  }
});


test('every catalog specialization has a complete, publishable track', () => {
  assert.equal(REMAINING_CURRICULA.length, 18);
  for (const pack of [...ADVANCED_CURRICULUM, ...REMAINING_CURRICULA]) {
    assert.ok(pack.track.units.length >= 2, pack.track.id);
    assert.equal(pack.lessons.length, 3, pack.track.id);
    for (const l of pack.lessons) {
      assert.deepEqual(lessonProblems(cleanLesson(l, pack.track.id)), [], pack.track.id + '/' + l.id);
      assert.ok(l.quiz.length >= 5, l.id);
      assert.ok(l.lab && l.lab.steps.length >= 2, l.id);
    }
  }
});

test('existing specialty tracks include one publishable applied workshop without creating new specialties', () => {
  assert.ok(SPECIALTY_TRACKS.length > 0);
  for (const pack of SPECIALTY_TRACKS) {
    const workshop = pack.lessons.filter((l) => l.id.endsWith('-applied-workshop'));
    assert.equal(workshop.length, 1, pack.track.id);
    const lesson = workshop[0];
    const unit = pack.track.units.find((u) => u.lessons.includes(lesson.id));
    assert.ok(unit, pack.track.id + ': workshop lesson is not attached to a unit');
    assert.deepEqual(lessonProblems(cleanLesson(lesson, pack.track.id)), [], pack.track.id + '/' + lesson.id);
    assert.ok(lesson.sections.length >= 4, lesson.id);
    assert.ok(lesson.quiz.length >= 5, lesson.id);
    assert.ok(lesson.lab.steps.length >= 3, lesson.id);
  }
});

test('every existing bundled learning track receives one publishable applied workshop', () => {
  const packs = [cyber, py, web, ai, cloud, ...SPECIALTY_TRACKS, ...ADVANCED_CURRICULUM, ...REMAINING_CURRICULA, ...DEEPENED_CURRICULA, ...PROFESSIONAL_CURRICULA];
  for (const pack of packs) {
    const expanded = pack.lessons.some((lesson) => lesson.id.endsWith('-applied-workshop'))
      ? pack
      : appliedWorkshop({ ...pack, specId: pack.specId || pack.track.id });
    const workshop = expanded.lessons.filter((lesson) => lesson.id.endsWith('-applied-workshop'));
    assert.equal(workshop.length, 1, pack.track.id);
    const lesson = workshop[0];
    assert.ok(expanded.track.units.some((unit) => unit.lessons.includes(lesson.id)), pack.track.id);
    assert.deepEqual(lessonProblems(cleanLesson(lesson, pack.track.id)), [], pack.track.id + '/' + lesson.id);
    assert.ok(lesson.sections.length >= 4, lesson.id);
    assert.ok(lesson.quiz.length >= 5, lesson.id);
    assert.ok(lesson.lab.steps.length >= 3, lesson.id);
  }
});
