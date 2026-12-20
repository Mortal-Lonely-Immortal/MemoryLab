'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const js = read('p5/deeptutor.js');
const py = read('docs-service/deeptutor/tutor_output_rules.py');
const llm = read('docs-service/deeptutor/services/llm_service.py');
const api = read('docs-service/deeptutor/routes/api_tutor.py');
const html = read('p5/index.html');

const KEY_RULES = [
  'Vibe Learning',
  'i-have-adhd',
  '[[FIGURE:1]]',
  '下一步：',
  '最多 5 条',
  '约 10–15 分钟',
  '不要自己写 SVG',
  '不写“如图所示”',
  '复述',
  '所以，如果……就会……',
];

test('CLEAN persona carries the merged Vibe Learning + i-have-adhd rules', () => {
  assert.match(js, /var CLEAN_PERSONA = `[\s\S]*?Vibe Learning × i-have-adhd[\s\S]*?`;/);
  for (const rule of KEY_RULES) {
    assert.ok(js.includes(rule), `CLEAN_PERSONA should include: ${rule}`);
  }
  assert.ok(!js.includes('**加粗**'), 'DeepTutor chat does not render Markdown bold; no literal ** markers');
  assert.ok(!js.includes('加粗只用于'), 'no Markdown bold instruction for the DeepTutor renderer');
  assert.ok(js.includes('不用 Markdown 加粗'), 'rules should explain the no-bold adaptation');
  assert.ok(!js.includes('3–7 步'), 'step count must respect the i-have-adhd list cap of 5');
});

test('Python rule module is the shared source for docs-service', () => {
  assert.match(py, /TUTOR_OUTPUT_RULES = """/);
  for (const rule of KEY_RULES) {
    assert.ok(py.includes(rule), `TUTOR_OUTPUT_RULES should include: ${rule}`);
  }
  assert.match(py, /TUTOR_OUTPUT_RULES_TEXT_ONLY = """/);
  assert.ok(!py.includes('**加粗**'), 'DeepTutor chat does not render Markdown bold; no literal ** markers');
  assert.ok(!py.includes('3–7 步'), 'step count must respect the i-have-adhd list cap of 5');
  assert.match(py, /def build_tutor_system_prompt\(/);
  assert.match(py, /VIBE_DIAGRAM_RULES = \(/);
  assert.match(py, /INSPECT_OUTPUT_RULES = \(/);
  const textOnly = py.match(/TUTOR_OUTPUT_RULES_TEXT_ONLY = """([\s\S]*?)"""/)[1];
  assert.ok(textOnly.includes('当前界面不渲染图'), 'text-only variant should explain no figure rendering');
  assert.ok(!textOnly.includes('[[FIGURE:1]]'), 'text-only variant must not emit the figure marker');
  assert.ok(!textOnly.includes('加粗只用于'), 'plain-text surfaces must not ask for Markdown bold');
  assert.ok(!textOnly.includes('**加粗**'), 'plain-text surfaces must not contain Markdown bold markup');
  assert.ok(!textOnly.includes('LaTeX'), 'plain-text surfaces must not rely on LaTeX rendering');
  const inspect = py.match(/INSPECT_OUTPUT_RULES = \(([\s\S]*?)\)/)[1];
  assert.ok(!inspect.includes('首次出现加粗'), 'inspect selection output is plain text; no Markdown bold');
  assert.ok(inspect.includes('纯文本'), 'inspect should require plain text');
});

test('AI TUTOR injects the text-only merged rules and keeps structure through the classical rewrite', () => {
  assert.match(llm, /from deeptutor\.tutor_output_rules import TUTOR_OUTPUT_RULES_TEXT_ONLY, build_tutor_system_prompt/);
  assert.match(llm, /system_prompt = build_tutor_system_prompt\(learn_rules, base_prompt, allow_figures=False\)/);
  assert.match(llm, /导师输出规则（Vibe Learning × i-have-adhd 适配版 · 文字界面/);
  assert.match(llm, /保留输出结构/);
  assert.match(llm, /\[\[FIGURE:n\]\]/);
  assert.ok(!llm.includes('[[FIGURE:1]]'), 'docs-service chat must not ask for figure markers it cannot render');
  assert.ok(!llm.includes('鼓励学生思考，可以在回答后提出引导性问题'), 'old guiding-question instruction should be replaced by one concrete next step');
  assert.ok(!llm.includes('如果学生看起来困惑，主动询问是否需要更基础的讲解'), 'old vague empathy instruction should be replaced');
});

test('inspect and visualize prompts use the adapted rules', () => {
  assert.match(api, /from deeptutor\.tutor_output_rules import INSPECT_OUTPUT_RULES, VIBE_DIAGRAM_RULES/);
  assert.match(api, /INSPECT_OUTPUT_RULES/);
  assert.match(api, /VIBE_DIAGRAM_RULES/);
  assert.match(py, /VIBE LEARNING DIAGRAM RULES/);
});

test('frontend cache-busting version is bumped for the persona change', () => {
  assert.ok(html.includes("deeptutor.js?v=20261220f"));
});

test('source references and MIT licenses are kept for both projects', () => {
  for (const rel of [
    'docs/reference/vibe-learning/LICENSE',
    'docs/reference/vibe-learning/answer-spec.md',
    'docs/reference/vibe-learning/SOURCE.md',
    'docs/reference/i-have-adhd/LICENSE',
    'docs/reference/i-have-adhd/SKILL.md',
    'docs/reference/i-have-adhd/SOURCE.md',
    'docs/导师输出规则-20261218.md',
  ]) {
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `missing reference file: ${rel}`);
  }
  const notices = read('THIRD_PARTY_NOTICES.md');
  assert.match(notices, /## Vibe Learning/);
  assert.match(notices, /## i-have-adhd/);
});
