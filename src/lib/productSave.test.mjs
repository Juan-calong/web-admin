import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import ts from 'typescript';

const source = readFileSync(new URL('./productSave.ts', import.meta.url), 'utf8');
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const { finishProductSave } = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'));

test('Salvar produto also saves a pending transport choice before leaving the page', async () => {
  const steps = [];
  const done = await finishProductSave({ pendingFiscal: true, saveFiscal: async () => { steps.push('fiscal'); }, leave: () => { steps.push('leave'); } });
  assert.equal(done, true);
  assert.deepEqual(steps, ['fiscal', 'leave']);
});

test('without a pending transport or fiscal change it only leaves', async () => {
  const steps = [];
  await finishProductSave({ pendingFiscal: false, saveFiscal: async () => { steps.push('fiscal'); }, leave: () => { steps.push('leave'); } });
  assert.deepEqual(steps, ['leave']);
});

test('a failed transport save keeps the page open instead of discarding the choice', async () => {
  const steps = [];
  const done = await finishProductSave({ pendingFiscal: true, saveFiscal: async () => { throw new Error('rejected'); },
    leave: () => { steps.push('leave'); } });
  assert.equal(done, false);
  assert.deepEqual(steps, []);
});

test('the product page wires every "Salvar produto" click through the pending transport save', () => {
  const page = readFileSync(new URL('../app/admin/products/[id]/page.tsx', import.meta.url), 'utf8');
  assert.match(page, /finishProductSave\(\{\s*pendingFiscal: hasUnsavedFiscalChanges,\s*saveFiscal: \(\) => saveFiscalM\.mutateAsync\(\)/);
  // Only the explicit "Voltar/Cancelar" buttons navigate inline; the single post-save navigation is inside finishProductSave.
  assert.equal(page.split('router.replace(returnTo);').length - 1, 1, 'the only navigation after saving goes through finishProductSave');
});
