import type { ProductAutomationStatus } from "@/lib/productFiscal";

const fiscalMessages: Record<string, string> = {
  ORDER_ITEM_BLING_READ_PENDING: "Consulta ao Bling pendente.",
  ORDER_ITEM_BLING_SYNC_PENDING: "Sincronização com o Bling pendente.",
  ORDER_ITEM_BLING_IDENTITY_MISMATCH: "Confira se SKU, GTIN, NCM e unidade correspondem ao produto ativo no Bling.",
  ORDER_ITEM_IDENTITY_DUPLICATE: "Resolva a duplicidade de SKU, GTIN ou vínculo com o Bling.",
  ORDER_ITEM_FISCAL_INVALID: "Complete os dados fiscais e confira a apresentação.",
  ORDER_ITEM_INACTIVE: "O produto está inativo.",
};

export function ProductAutomation({ automation }: { automation: ProductAutomationStatus }) {
  const fiscal = automation.fiscal;
  return (
    <p className="text-sm" role="status">
      {fiscal.status === "VERIFIED" ? "Cadastro fiscal verificado no Bling." :
        fiscalMessages[fiscal.code ?? ""] ?? "Validação fiscal pendente."}
    </p>
  );
}
