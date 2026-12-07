import test from 'node:test';
import assert from 'node:assert/strict';
import { SPECS } from '../content/specializations.js';
import { DEEPENED_CURRICULA } from '../content/deepened-curricula.js';
import { cleanLesson, cleanTrack, lessonProblems } from '../learn.js';

test('every catalog specialization receives one additive deepening unit', () => {
  assert.equal(DEEPENED_CURRICULA.length, SPECS.length);
  assert.deepEqual(new Set(DEEPENED_CURRICULA.map((x) => x.specId)), new Set(SPECS.map((x) => x.id)));
  assert.equal(new Set(DEEPENED_CURRICULA.map((x) => x.track.id)).size, SPECS.length);

  for (const pack of DEEPENED_CURRICULA) {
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

test('new unit IDs do not collide with existing catalog track units', () => {
  const currentUnitIds = new Set([
    'u-eh-foundation','u-eh-assessment','u-ns-basics','u-ns-defense','u-ws-basics','u-ws-defense',
    'u-bt-monitor','u-bt-response','u-df-foundations','u-df-analysis','u-ir-triage','u-ir-learning',
    'u-cr-hash','u-cr-keys',
    ...SPECS.map((s) => s.id + '-unit-1'),
    ...SPECS.map((s) => s.id + '-unit-2')
  ]);
  for (const pack of DEEPENED_CURRICULA) {
    const unitId = pack.track.units[0].id;
    assert.ok(!currentUnitIds.has(unitId), unitId);
  }
});
