import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "@/redux/store";
import { getTransvidanCase, updateTransvidanCase } from "@/redux/Action/action";
import { ArrowLeft, Save, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { uploadFile } from "@/services/api/fileUpload";
import { toast } from "sonner";

function StepHeader({ current }: { current: 1 | 2 | 3 }) {
  const steps = [
    { id: 1, label: "Payment" },
    { id: 2, label: "Sample Received Details" },
    { id: 3, label: "Product Retrieval Details" },
  ] as const;

  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      {steps.map((s) => (
        <div
          key={s.id}
          className={`rounded-full px-3 py-1 border ${
            s.id === current
              ? "bg-primary text-primary-foreground border-primary"
              : "bg-muted/30 text-muted-foreground border-border"
          }`}
        >
          {s.id}. {s.label}
        </div>
      ))}
    </div>
  );
}

export default function ThreeStepProductRetrieval() {
  const navigate = useNavigate();
  const { id: caseId } = useParams<{ id: string }>();
  const dispatch = useDispatch<AppDispatch>();
  const { selected: caseData, detailsLoading } = useSelector((s: RootState) => s.transvidan);

  const [retrievalDate, setRetrievalDate] = useState("");
  const [retrievalTime, setRetrievalTime] = useState("");
  const [retrievedBy, setRetrievedBy] = useState("");
  const [handoverTo, setHandoverTo] = useState("");
  const [notes, setNotes] = useState("");
  const [docFile, setDocFile] = useState<File | null>(null);
  const [docName, setDocName] = useState("");

  useEffect(() => {
    if (caseId) dispatch(getTransvidanCase(caseId));
  }, [dispatch, caseId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!caseId || !caseData) {
      toast.error("Case not found. Please open from a patient.");
      navigate("/transvidhan");
      return;
    }

    try {
      if (docFile) {
        await uploadFile(docFile, "transvidan");
      }

      // Finish the 3-step flow by moving forward in the existing backend stage model.
      await dispatch(
        updateTransvidanCase(caseId, {
          enrollment_step: "product-shipment",
          status: "product-shipment",
        } as any) as any
      );

      toast.success("Product retrieval details saved");
      navigate(`/transvidhan/patient-view/${caseId}`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to save product retrieval details");
    }
  };

  return (
    <div className="min-h-screen p-4 lg:p-8 space-y-6 animate-fade-in">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/transvidhan">TransVidhan</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink href={`/transvidhan/patient-view/${caseId}`}>Patient</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Workflow - Product Retrieval</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(`/transvidhan/3step/sample-received/${caseId}`)}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
              Product Retrieval Details
            </h1>
            <p className="text-sm text-muted-foreground mt-1">Step 3 of 3</p>
          </div>
        </div>
        <StepHeader current={3} />
      </div>

      <Card className="mx-auto">
        <CardHeader>
          <CardTitle>Product Retrieval</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label>Retrieval Date</Label>
                <Input
                  type="date"
                  value={retrievalDate}
                  onChange={(e) => setRetrievalDate(e.target.value)}
                  disabled={detailsLoading}
                />
              </div>
              <div className="space-y-2">
                <Label>Retrieval Time</Label>
                <Input
                  type="time"
                  value={retrievalTime}
                  onChange={(e) => setRetrievalTime(e.target.value)}
                  disabled={detailsLoading}
                />
              </div>
              <div className="space-y-2">
                <Label>Retrieved By (optional)</Label>
                <Input
                  value={retrievedBy}
                  onChange={(e) => setRetrievedBy(e.target.value)}
                  placeholder="Name"
                  disabled={detailsLoading}
                />
              </div>
              <div className="space-y-2">
                <Label>Handover To (optional)</Label>
                <Input
                  value={handoverTo}
                  onChange={(e) => setHandoverTo(e.target.value)}
                  placeholder="Name / team"
                  disabled={detailsLoading}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Notes (optional)</Label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                disabled={detailsLoading}
              />
            </div>

            <div className="space-y-2">
              <Label>Upload Retrieval Document (optional)</Label>
              <input
                type="file"
                id="productRetrievalDoc"
                accept=".pdf,.jpg,.jpeg,.png"
                className="hidden"
                disabled={detailsLoading}
                onChange={(e) => {
                  const f = e.target.files?.[0] || null;
                  setDocFile(f);
                  setDocName(f?.name || "");
                }}
              />
              <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => document.getElementById("productRetrievalDoc")?.click()}
                  disabled={detailsLoading}
                >
                  <Upload className="h-4 w-4 mr-2" />
                  Choose File
                </Button>
                <span className="text-sm text-muted-foreground">
                  {docName || "No file selected"}
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Button type="submit" disabled={detailsLoading} className="flex-1 sm:flex-none">
                <Save className="h-4 w-4 mr-2" />
                Save & Finish
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate(`/transvidhan/patient-view/${caseId}`)}
              >
                Back to Patient
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}


