import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const lessons=JSON.parse(await readFile(new URL('../content/lessons.json',import.meta.url)));
const course=JSON.parse(await readFile(new URL('../content/course.json',import.meta.url)));
const validURL=url=>assert.match(url,/^https?:\/\//);
test('all official sessions are represented once, without holidays',()=>{
  assert.equal(lessons.length,25);assert.equal(new Set(lessons.map(x=>x.id)).size,25);
  assert.equal(lessons.filter(x=>x.part===1).length,11);assert.equal(lessons.filter(x=>x.part===2).length,14);
  assert.equal(lessons[0].date,'2026-09-02');assert.equal(lessons.at(-1).date,'2026-12-07');
  for(const lesson of lessons){
    assert.match(lesson.id,/^lesson-\d{2}$/);assert.match(lesson.date,/^2026-\d{2}-\d{2}$/);
    assert.ok(['lecture','sharing','guest','project'].includes(lesson.kind));
    assert.ok(/[\u4e00-\u9fff]/.test(lesson.title));assert.ok(lesson.summary.trim().length>0);
    assert.equal(lesson.objectives.length,3);assert.ok(lesson.sections.length>=2);
    assert.ok(lesson.sections.every(x=>x.title&&x.paragraphs.every(p=>typeof p==='string'&&p.length>30)));
    assert.equal(lesson.questions.length,2);assert.ok(lesson.practice.length>20);
    assert.ok(lesson.terms.length>=2);assert.ok(lesson.terms.every(t=>t.en&&t.zh&&t.description));
    for(const resource of lesson.resources){validURL(resource.url);assert.ok(resource.label);}
    assert.ok(!['2026-09-07','2026-10-12','2026-11-25'].includes(lesson.date));
  }
});
test('five assignments retain official dates, resources and grading',()=>{
  assert.equal(course.assignments.length,5);
  assert.deepEqual(course.assignments.map(x=>x.weight),[10,10,20,20,10]);
  assert.deepEqual(course.assignments.map(x=>x.due),['2026-09-20','2026-10-04','2026-10-20','2026-11-10','2026-11-24']);
  for(const a of course.assignments){assert.ok(a.release<a.due);assert.ok(a.steps.length>=3);assert.ok(a.deliverables.length>=2);assert.ok(a.selfStudy);validURL(a.source);a.resources.forEach(r=>validURL(r.url));}
  assert.equal(course.overview.grading.reduce((sum,row)=>sum+row.weight,0),100);
});
test('project, prerequisites and resource policies are available',()=>{
  assert.equal(course.project.tracks.length,2);assert.equal(course.project.milestones.length,3);
  assert.equal(course.project.milestones.reduce((sum,row)=>sum+row.weight,0),20);
  assert.ok(course.project.checklist.length>=5);assert.equal(course.setup.length,4);
  for(const key of ['setup','references','policies','sources']){assert.ok(course[key].length);course[key].forEach(x=>validURL(x.url));}
  assert.ok(course.overview.prerequisites.length);assert.ok(course.overview.format.length);
  assert.ok(course.policies.some(x=>/差异/.test(x.title)));
});
test('restricted course slides are explicitly labeled',()=>{
  const restricted=lessons.flatMap(x=>x.resources).filter(x=>x.url.includes('protected'));
  assert.equal(restricted.length,3);assert.ok(restricted.every(x=>/受限/.test(x.label)));
});
