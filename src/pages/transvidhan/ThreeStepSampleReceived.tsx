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

export default function ThreeStepSampleReceived() {
  const navigate = useNavigate();
  const { id: caseId } = useParams<{ id: string }>();
  const dispatch = useDispatch<AppDispatch>();
  const { selected: caseData, detailsLoading } = useSelector((s: RootState) => s.transvidan);

  const [receivedDate, setReceivedDate] = useState("");
  const [receivedTime, setReceivedTime] = useState("");
  const [receivedBy, setReceivedBy] = useState("");
  const [condition, setCondition] = useState("");
  const [remarks, setRemarks] = useState("");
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

      // Advance to next step (using existing backend stage model)
      await dispatch(
        updateTransvidanCase(caseId, {
          enrollment_step: "sample-processing",
          status: "sample-processing",
        } as any) as any
      );

      toast.success("Sample received details saved");
      navigate(`/transvidhan/3step/product-retrieval/${caseId}`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to save sample received details");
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
            <BreadcrumbPage>Workflow - Sample Received</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(`/transvidhan/3step/payment/${caseId}`)}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
              Sample Received Details
            </h1>
            <p className="text-sm text-muted-foreground mt-1">Step 2 of 3</p>
          </div>
        </div>
        <StepHeader current={2} />
      </div>

      <Card className="mx-auto">
        <CardHeader>
          <CardTitle>Sample Received</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label>Received Date</Label>
                <Input
                  type="date"
                  value={receivedDate}
                  onChange={(e) => setReceivedDate(e.target.value)}
                  disabled={detailsLoading}
                />
              </div>
              <div className="space-y-2">
                <Label>Received Time</Label>
                <Input
                  type="time"
                  value={receivedTime}
                  onChange={(e) => setReceivedTime(e.target.value)}
                  disabled={detailsLoading}
                />
              </div>
              <div className="space-y-2">
                <Label>Received By</Label>
                <Input
                  value={receivedBy}
                  onChange={(e) => setReceivedBy(e.target.value)}
                  placeholder="Name"
                  disabled={detailsLoading}
                />
              </div>
              <div className="space-y-2">
                <Label>Condition (optional)</Label>
                <Input
                  value={condition}
                  onChange={(e) => setCondition(e.target.value)}
                  placeholder="e.g., Cold chain intact"
                  disabled={detailsLoading}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Remarks (optional)</Label>
              <Textarea
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                rows={3}
                disabled={detailsLoading}
              />
            </div>

            <div className="space-y-2">
              <Label>Upload Receiving Document (optional)</Label>
              <input
                type="file"
                id="sampleReceivedDoc"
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
                  onClick={() => document.getElementById("sampleReceivedDoc")?.click()}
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
                Save & Continue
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


