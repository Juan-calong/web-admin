// One click on "Salvar produto" also saves a pending transport condition or fiscal change (they use their own request),
// before leaving the page. If that second save fails, the page stays open with its error instead of discarding the choice.
export async function finishProductSave({ pendingFiscal, saveFiscal, leave }: {
  pendingFiscal: boolean;
  saveFiscal: () => Promise<unknown>;
  leave: () => void | Promise<void>;
}): Promise<boolean> {
  if (pendingFiscal) {
    try {
      await saveFiscal();
    } catch {
      return false;
    }
  }
  await leave();
  return true;
}
