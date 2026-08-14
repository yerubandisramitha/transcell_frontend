import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

type Step = 1 | 2 | 3;

type Props = {
  current: Step;
  caseId?: string;
  caseData?: any;
  className?: string;
};

export function ProcedureStepHeader({ current, caseId, caseData, className }: Props) {
  const navigate = useNavigate();

  const isPaymentDone = useMemo(() => {
    const status = caseData?.status;
    const step = caseData?.enrollment_step;
    const paymentStatus = caseData?.payment_status;
    return status === "payment-completed" || step === "work-orders" || paymentStatus === "PAID";
  }, [caseData]);

  const isSampleReceivedDone = useMemo(() => {
    const status = caseData?.status;
    const step = caseData?.enrollment_step;
    return (
      status === "sample-processing" ||
      step === "sample-processing" ||
      status === "product-shipment" ||
      step === "product-shipment"
    );
  }, [caseData]);

  const steps = useMemo(
    () =>
      [
        { id: 1, label: "Payment", shortLabel: "Payment", canGo: true, path: caseId ? `/transvidhan/procedure/workflow/payment/${caseId}` : "" },
        {
          id: 2,
          label: "Sample Received Details",
          shortLabel: "Sample",
          canGo: Boolean(caseId) && isPaymentDone,
          path: caseId ? `/transvidhan/procedure/workflow/sample-received/${caseId}` : "",
        },
        {
          id: 3,
          label: "Product Retrieval Details",
          shortLabel: "Retrieval",
          canGo: Boolean(caseId) && isSampleReceivedDone,
          path: caseId ? `/transvidhan/procedure/workflow/product-retrieval/${caseId}` : "",
        },
      ] as const,
    [caseId, isPaymentDone, isSampleReceivedDone]
  );

  const nextPath =
    current === 1 && isPaymentDone && caseId
      ? `/transvidhan/procedure/workflow/sample-received/${caseId}`
      : current === 2 && isSampleReceivedDone && caseId
        ? `/transvidhan/procedure/workflow/product-retrieval/${caseId}`
        : "";

  return (
    <div className={`flex flex-wrap items-center gap-1.5 sm:gap-2 ${className || ""}`.trim()}>
      {steps.map((s) => {
        const isActive = s.id === current;
        const isDisabled = !s.canGo;
        return (
          <button
            key={s.id}
            type="button"
            onClick={() => {
              if (!s.path || isDisabled) return;
              navigate(s.path);
            }}
            aria-disabled={isDisabled}
            className={[
              "rounded-full px-2 sm:px-3 py-0.5 sm:py-1 border text-xs sm:text-sm transition-colors",
              isActive
                ? "bg-primary text-primary-foreground border-primary"
                : isDisabled
                  ? "bg-muted/30 text-muted-foreground border-border opacity-60 cursor-not-allowed"
                  : "bg-muted/30 text-foreground border-border hover:bg-muted/50",
            ].join(" ")}
            title={
              isDisabled && s.id === 2
                ? "Complete Payment to open this step"
                : isDisabled && s.id === 3
                  ? "Complete Sample Received Details to open this step"
                  : undefined
            }
          >
            <span className="hidden sm:inline">{s.id}. {s.label}</span>
            <span className="sm:hidden">{s.id}. {s.shortLabel}</span>
          </button>
        );
      })}

      {nextPath ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="ml-auto gap-1 sm:gap-2 h-7 sm:h-8 px-2 sm:px-3 text-xs sm:text-sm"
          onClick={() => navigate(nextPath)}
        >
          <span className="hidden xs:inline">Next</span>
          <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
        </Button>
      ) : null}
    </div>
  );
}
