"use client";

import type { FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { endpoints } from "@/lib/endpoints";

export type ManualPostalStatus = {
  state: "AVAILABLE" | "OPERATOR" | "REQUESTED" | "EXTERNAL";
  mine?: boolean;
  cancellable?: boolean;
  carrier?: string;
  service?: string;
  trackingCode?: string;
  automatic?: boolean;
  eligibility?: { state: "READY" | "BLOCKED"; code?: string };
};

function postalMessage(code?: string) {
  if (code === "ORDER_POSTAL_TRANSPORT_CONDITION_REQUIRED" || code === "ORDER_POSTAL_PRESENTATION_CHANGED") {
    return "Salve a condição de transporte na apresentação cadastrada. O Worker retomará a expedição.";
  }
  if (["ORDER_ITEM_POSTAL_EVIDENCE_REQUIRED", "ORDER_POSTAL_CLASSIFICATION_UNCONFIRMED", "ORDER_POSTAL_CONTENT_UNCONFIRMED", "ORDER_POSTAL_OTHER_CONDITION", "ORDER_POSTAL_GROUND_SERVICE_UNCONFIRMED"].includes(code ?? "")) {
    return "A modalidade ainda não está confirmada para todo o conteúdo do pedido.";
  }
  if (code?.includes("CARTON") || code?.includes("PACKAGE") || code?.includes("PREFLIGHT")) {
    return "Confira o endereço de entrega e o acondicionamento do pedido.";
  }
  if (code?.includes("CONTRACT") || code?.includes("SERVICE")) return "Confirme a modalidade contratada para este pedido.";
  return "Confira os dados do pedido antes de solicitar a etiqueta.";
}

function readPdf(file: File): Promise<string> {
  if (file.size === 0 || file.size > 1024 * 1024) return Promise.reject(new Error("Use um PDF de até 1 MB."));
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Não foi possível ler o PDF."));
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.readAsDataURL(file);
  });
}

export function ManualPostalHandoff({ orderId, status, onChange }: {
  orderId: string;
  status: ManualPostalStatus;
  onChange: () => Promise<unknown>;
}) {
  const request = useMutation({
    mutationFn: (body: Record<string, unknown>) => status.automatic && body.action === "GENERATE"
      ? api.post(endpoints.adminOrderShipping.generateLabel(orderId), {})
      : api.post(
      `${endpoints.adminOrderShipping.byOrder(orderId)}/manual-postal`, body,
      { headers: { "Content-Type": "application/vnd.keyfi.postal+json" } },
    ),
    onSuccess: async ({ data }) => {
      toast.success(data.state === "REQUESTED" || data.dispatchState === "QUEUED" ? "Geração solicitada." :
        data.state === "EXTERNAL" ? "Etiqueta externa registrada." : "Expedição sob responsabilidade do operador.");
      await onChange();
    },
    onError: (error) => {
      const code = (error as { response?: { data?: { code?: string } } }).response?.data?.code;
      toast.error(code ? postalMessage(code) : "Não foi possível atualizar a expedição.");
      void onChange();
    },
  });

  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const file = fields.get("file");
    if (!(file instanceof File)) return;
    try {
      request.mutate({
        action: "REGISTER",
        carrier: fields.get("carrier"), service: fields.get("service"), trackingCode: fields.get("trackingCode"),
        authorizationRef: fields.get("authorizationRef"), accessKey: fields.get("accessKey"),
        compatibleAndIssued: fields.has("confirmed"), labelPdfBase64: await readPdf(file),
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "PDF inválido.");
    }
  }

  async function openExternalLabel() {
    try {
      const { data } = await api.get(endpoints.adminOrderShipping.label(orderId), { responseType: "blob" });
      const url = URL.createObjectURL(data);
      window.open(url, "_blank", "noopener,noreferrer");
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch { toast.error("Etiqueta indisponível."); }
  }

  return (
    <section className="space-y-3 rounded-xl border p-4" aria-label="Exceção postal">
      {status.eligibility && <p role="status">{
        status.eligibility.state === "READY" ? "Modalidade disponível para os itens do pedido." : postalMessage(status.eligibility.code)
      }</p>}
      {status.automatic && status.eligibility?.state === "READY" && <Button type="button" disabled={request.isPending}
        onClick={() => request.mutate({ action: "GENERATE" })}>Acompanhar geração da etiqueta</Button>}
      {status.state === "AVAILABLE" && !status.automatic && <Button type="button" disabled={request.isPending}
        onClick={() => request.mutate({ action: "ASSUME" })}>Assumir expedição</Button>}
      {status.state === "REQUESTED" && <>
        <p>Geração solicitada aos Correios.</p>
        {status.mine && status.cancellable && <Button type="button" variant="outline" disabled={request.isPending}
          onClick={() => request.mutate({ action: "CANCEL_GENERATE" })}>Cancelar solicitação</Button>}
      </>}
      {status.state === "OPERATOR" && (status.mine ? <>
        <Button type="button" disabled={request.isPending || status.eligibility?.state === "BLOCKED"}
          onClick={() => request.mutate({ action: "GENERATE" })}>Gerar etiqueta Correios</Button>
        <details>
          <summary className="cursor-pointer">Registrar etiqueta externa</summary>
          <form className="mt-3 grid gap-3" onSubmit={register}>
            {[
              ["carrier", "Transportadora"], ["service", "Modalidade"], ["trackingCode", "Rastreio"],
              ["authorizationRef", "Referência da permissão de transporte"], ["accessKey", "Chave da NF-e"],
            ].map(([name, title]) => <label className="grid gap-1 text-sm" key={name}>{title}
              <input className="rounded-md border px-2 py-1" name={name} required maxLength={name === "accessKey" ? 44 : name === "trackingCode" ? 80 : 120}
                pattern={name === "accessKey" ? "[0-9]{44}" : undefined} />
            </label>)}
            <label className="grid gap-1 text-sm">Etiqueta em PDF<input name="file" type="file" accept="application/pdf" required /></label>
            <label className="flex items-start gap-2 text-sm"><input name="confirmed" type="checkbox" required />
              Confirmei a permissão para o conteúdo e acondicionamento. A transportadora emitiu esta etiqueta para um único volume deste pedido.
            </label>
            <Button type="submit" disabled={request.isPending}>Salvar etiqueta e rastreio</Button>
          </form>
        </details>
      </> : <p>Expedição assumida por outro operador.</p>)}
      {status.state === "EXTERNAL" && <>
        <p>{status.carrier} · {status.service} · {status.trackingCode}</p>
        <Button type="button" variant="outline" onClick={openExternalLabel}>Abrir etiqueta registrada</Button>
      </>}
    </section>
  );
}
