import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

const path = new URL('./TransportConditionField.tsx', import.meta.url);
const source = readFileSync(path, 'utf8').replace(/^import .*;\n/gm, '');
const binding = '__keyfiTransportConditionTest';
globalThis[binding] = { React, useId: React.useId, Label: props => React.createElement('label', props) };
const js = ts.transpileModule(`const { React, useId, Label } = globalThis.${binding};\n` + source, {
  compilerOptions: { jsx: ts.JsxEmit.React, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const { TransportConditionField } = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'));
delete globalThis[binding];

function render(props) {
  return renderToStaticMarkup(React.createElement(TransportConditionField, { value: '', onChange() {}, ...props }));
}

test('an imported condition is visibly pending without preselecting PADRÃO', () => {
  const page = render({ confirmationRequired: true });
  assert.match(page, /Confirme a condição de transporte/);
  assert.match(page, /value="" disabled="" selected=""/);
  assert.doesNotMatch(page, /value="STANDARD" selected=""/);
});

test('a valid historical PADRÃO is shown in force, without asking Nicolas to confirm it', () => {
  const page = render({ value: 'STANDARD', imported: true });
  assert.match(page, /value="STANDARD" selected=""/);
  assert.match(page, /Condição mantida do histórico do produto/);
  assert.doesNotMatch(page, /Confirme a condição de transporte/);
  assert.doesNotMatch(render({ value: 'OTHER', imported: true }), /Condição mantida do histórico/);
});

test('a confirmed choice does not repeat the confirmation instruction', () => {
  const page = render({ value: 'STANDARD' });
  assert.match(page, /value="STANDARD" selected=""/);
  assert.doesNotMatch(page, /Confirme a condição de transporte/);
});

const contractDirectory = process.env.KEYFI_RC1_CONTRACT_DIR;
test('the candidate response restores the confirmed Admin choice', { skip: !contractDirectory }, () => {
  const saved = JSON.parse(readFileSync(contractDirectory + '/admin-transport.json', 'utf8'));
  assert.equal(saved.transportConditionStatus, 'CONFIRMED');
  const page = render({ value: saved.transportCondition, confirmationRequired: false });
  assert.match(page, /value="STANDARD" selected=""/);
  assert.doesNotMatch(page, /Confirme a condição de transporte/);
});
