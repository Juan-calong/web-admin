"use client";

import { useId, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateAdminProductFiscal, type ProductAutomationStatus, type ProductTransport } from "@/lib/productFiscal";

const fiscalMessages: Record<string, string> = {
  ORDER_ITEM_BLING_READ_PENDING: "Consulta ao Bling pendente. Salve novamente para consultar ou aguarde o processamento do Worker.",
  ORDER_ITEM_BLING_IDENTITY_MISMATCH: "Confira se o produto está ativo no Bling e se SKU, GTIN, NCM e unidade correspondem ao cadastro.",
  ORDER_ITEM_IDENTITY_DUPLICATE: "Resolva a duplicidade de SKU, GTIN ou vínculo com o Bling.",
  ORDER_ITEM_FISCAL_INVALID: "Complete os dados fiscais e confira a apresentação.",
  ORDER_ITEM_INACTIVE: "O produto está inativo.",
};

export function ProductAutomation({ productId, automation, onChanged }: {
  productId: string;
  automation: ProductAutomationStatus;
  onChanged: () => Promise<void>;
}) {
  const id = useId();
  const [classification, setClassification] = useState<ProductTransport["classification"]>(automation.transport?.classification ?? "UNKNOWN");
  const [sourceReference, setSourceReference] = useState(automation.transport?.sourceReference ?? "");
  const [cartonReference, setCartonReference] = useState(automation.transport?.carton?.reference ?? "");
  const [maxUnits, setMaxUnits] = useState(String(automation.transport?.carton?.maxUnits ?? ""));
  const [maxTopLoad, setMaxTopLoad] = useState(String(automation.transport?.carton?.maxTopLoadGrams ?? ""));
  const fiscal = automation.fiscal;
  const save = useMutation({
    mutationFn: () => updateAdminProductFiscal(productId, {
      transport: {
        classification, sourceReference,
        ...(classification === "NON_DANGEROUS" && cartonReference.trim()
          ? { carton: { reference: cartonReference, maxUnits: Number(maxUnits), maxTopLoadGrams: Number(maxTopLoad) } }
          : {}),
      },
    }),
    onSuccess: async () => {
      await onChanged();
      toast.success("Dados de transporte salvos.");
    },
    onError: () => toast.error("Confira a referência e os limites de acondicionamento."),
  });
  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 p-4">
      <p className="text-sm" role="status">
        {fiscal.status === "VERIFIED" ? "Cadastro fiscal verificado no Bling." :
          fiscalMessages[fiscal.code ?? ""] ?? "Validação fiscal pendente. Confira os dados e salve o cadastro."}
      </p>
      <div className="grid gap-2">
        <Label htmlFor={id + "-classification"}>Classificação de transporte</Label>
        <select id={id + "-classification"} className="h-10 rounded-md border px-3"
          value={classification} onChange={(event) => setClassification(event.target.value as ProductTransport["classification"])}>
          <option value="UNKNOWN">Pendente</option>
          <option value="NON_DANGEROUS">Não perigoso para transporte</option>
          <option value="RESTRICTED">Com restrição de transporte</option>
        </select>
        <Label htmlFor={id + "-source"}>Referência da FDS ou declaração do fabricante</Label>
        <Input id={id + "-source"} value={sourceReference} maxLength={250} onChange={(event) => setSourceReference(event.target.value)} />
      </div>
      {classification === "NON_DANGEROUS" && (
        <div className="grid gap-2 sm:grid-cols-3">
          <div>
            <Label htmlFor={id + "-carton"}>Caixa para envio conjunto</Label>
            <Input id={id + "-carton"} value={cartonReference} onChange={(event) => setCartonReference(event.target.value)} />
          </div>
          <div>
            <Label htmlFor={id + "-units"}>Máximo de unidades</Label>
            <Input id={id + "-units"} type="number" min={1} max={1000} value={maxUnits} onChange={(event) => setMaxUnits(event.target.value)} />
          </div>
          <div>
            <Label htmlFor={id + "-load"}>Carga superior em gramas</Label>
            <Input id={id + "-load"} type="number" min={0} max={30000} value={maxTopLoad} onChange={(event) => setMaxTopLoad(event.target.value)} />
          </div>
        </div>
      )}
      <Button type="button" variant="outline" onClick={() => save.mutate()} disabled={save.isPending ||
        sourceReference.trim().length < 3 ||
        (classification === "NON_DANGEROUS" && Boolean(cartonReference.trim()) && (!maxUnits || !maxTopLoad))}>
        {save.isPending ? "Salvando…" : "Salvar dados de transporte"}
      </Button>
    </div>
  );
}
