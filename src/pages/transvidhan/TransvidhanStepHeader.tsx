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

export function ThreeStepHeader({ current, caseId, caseData, className }: Props) {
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
        { id: 1, label: "Payment", canGo: true, path: caseId ? `/transvidhan/workflow/payment/${caseId}` : "" },
        {
          id: 2,
          label: "Sample Received Details",
          canGo: Boolean(caseId) && isPaymentDone,
          path: caseId ? `/transvidhan/workflow/sample-received/${caseId}` : "",
        },
        {
          id: 3,
          label: "Product Retrieval Details",
          canGo: Boolean(caseId) && isSampleReceivedDone,
          path: caseId ? `/transvidhan/workflow/product-retrieval/${caseId}` : "",
        },
      ] as const,
    [caseId, isPaymentDone, isSampleReceivedDone]
  );

  const nextPath =
    current === 1 && isPaymentDone && caseId
      ? `/transvidhan/workflow/sample-received/${caseId}`
      : current === 2 && isSampleReceivedDone && caseId
        ? `/transvidhan/workflow/product-retrieval/${caseId}`
        : "";

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className || ""}`.trim()}>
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
              "rounded-full px-3 py-1 border text-sm transition-colors",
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
            {s.id}. {s.label}
          </button>
        );
      })}

      {nextPath ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="ml-auto gap-2"
          onClick={() => navigate(nextPath)}
        >
          Next <ArrowRight className="h-4 w-4" />
        </Button>
      ) : null}
    </div>
  );
}


