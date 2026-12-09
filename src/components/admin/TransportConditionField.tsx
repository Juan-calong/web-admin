import { useId } from "react";
import { Label } from "@/components/ui/label";
import type { TransportCondition } from "@/lib/productFiscal";

export function TransportConditionField({ value, onChange, confirmationRequired = false, imported = false }: {
  value: TransportCondition | "";
  onChange: (value: TransportCondition | "") => void;
  confirmationRequired?: boolean;
  imported?: boolean;
}) {
  const id = useId();
  const help = {
    GROUND_ONLY: "Use quando o produto é aceito no fluxo postal terrestre e tem restrição aérea.",
    OTHER: "A expedição aguarda uma modalidade compatível ou a confirmação da condição.",
  };
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>Condição de transporte</Label>
      <select id={id} aria-describedby={id + "-help"} className="h-11 rounded-xl border bg-background px-3"
        value={value} onChange={event => onChange(event.target.value as TransportCondition | "")}>
        <option value="" disabled>Selecione a condição</option>
        <option value="STANDARD">PADRÃO</option>
        <option value="GROUND_ONLY">SOMENTE TERRESTRE</option>
        <option value="OTHER">OUTRA CONDIÇÃO</option>
      </select>
      <p id={id + "-help"} className="text-sm text-muted-foreground">
        {confirmationRequired ? "Confirme a condição de transporte e salve o cadastro para habilitar novas cotações."
          : imported && value === "STANDARD" ? "Condição mantida do histórico do produto. As cotações seguem habilitadas; altere somente se a condição mudou."
          : (value === "GROUND_ONLY" || value === "OTHER") ? help[value]
            : "Consulte o fornecedor para a apresentação cadastrada."}
      </p>
    </div>
  );
}
