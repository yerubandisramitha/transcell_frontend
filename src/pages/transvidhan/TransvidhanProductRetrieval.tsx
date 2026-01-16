import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "@/redux/store";
import { generateTransvidanAccountabilityPdf, getTransvidanCase, updateTransvidanCase } from "@/redux/Action/action";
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
import { ThreeStepHeader } from "./TransvidhanStepHeader";

const splitDateTime = (iso?: string) => {
  if (!iso) return { date: "", time: "" };
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { date: "", time: "" };
  const date = d.toISOString().slice(0, 10);
  const time = d.toISOString().slice(11, 16);
  return { date, time };
};

const joinDateTime = (date: string, time: string) => {
  if (!date || !time) return undefined;
  return `${date}T${time}:00.000Z`;
};

export default function ThreeStepProductRetrieval() {
  const navigate = useNavigate();
  const { id: caseId } = useParams<{ id: string }>();
  const dispatch = useDispatch<AppDispatch>();
  const { selected: caseData, detailsLoading } = useSelector((s: RootState) => s.transvidan);

  const isViewOnly = useMemo(() => {
    const status = (caseData as any)?.status;
    const remaining = (caseData as any)?.remaining_cassettes_cryo_preserved;
    return status === "product-shipment" && Number(remaining) === 0;
  }, [caseData]);

  const [retrievalDate, setRetrievalDate] = useState("");
  const [retrievalTime, setRetrievalTime] = useState("");

  const [deliveryHospitalDemographics, setDeliveryHospitalDemographics] = useState("");
  const [doctorDemographics, setDoctorDemographics] = useState("");

  const [totalCassettesDispatched, setTotalCassettesDispatched] = useState<string>("");
  const [logisticsDetails, setLogisticsDetails] = useState("");

  const [notes, setNotes] = useState("");
  const [docFile, setDocFile] = useState<File | null>(null);
  const [docName, setDocName] = useState("");

  useEffect(() => {
    if (caseId) dispatch(getTransvidanCase(caseId));
  }, [dispatch, caseId]);

  useEffect(() => {
    if (!caseData) return;

    const pr = (caseData as any).product_retrieval_details || {};
    const dt = splitDateTime(pr.product_retrieval_datetime);
    if (!retrievalDate && dt.date) setRetrievalDate(dt.date);
    if (!retrievalTime && dt.time) setRetrievalTime(dt.time);

    if (!deliveryHospitalDemographics && pr.delivery_hospital_details_demographics)
      setDeliveryHospitalDemographics(pr.delivery_hospital_details_demographics);
    if (!doctorDemographics && pr.doctor_details_demographics)
      setDoctorDemographics(pr.doctor_details_demographics);

    if (!totalCassettesDispatched && typeof (caseData as any).total_cassettes_dispatched === "number")
      setTotalCassettesDispatched(String((caseData as any).total_cassettes_dispatched));
    if (!logisticsDetails && pr.logistics_details) setLogisticsDetails(pr.logistics_details);
  }, [
    caseData,
    retrievalDate,
    retrievalTime,
    deliveryHospitalDemographics,
    doctorDemographics,
    totalCassettesDispatched,
    logisticsDetails,
  ]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!caseId || !caseData) {
      toast.error("Case not found. Please open from a patient.");
      navigate("/transvidhan");
      return;
    }

    if (isViewOnly) {
      navigate(`/transvidhan/patient-view/${caseId}`);
      return;
    }

    const totalCryoPreserved = Number((caseData as any)?.total_cassettes_cryo_preserved);
    const dispatchedCount = Number(totalCassettesDispatched);

    if (!retrievalDate || !retrievalTime) {
      toast.error("Please enter date and time.");
      return;
    }

    if (!deliveryHospitalDemographics.trim()) {
      toast.error("Delivery hospital details demographics is required.");
      return;
    }
    if (!doctorDemographics.trim()) {
      toast.error("Doctor detail demographics is required.");
      return;
    }

    if (totalCassettesDispatched === "" || Number.isNaN(dispatchedCount) || dispatchedCount < 0) {
      toast.error("Please enter no of cassettes dispatched.");
      return;
    }

    if (!logisticsDetails.trim()) {
      toast.error("Logistics details is required.");
      return;
    }

    // Can't dispatch more than what we have cryo preserved (from Step 2)
    if (!Number.isFinite(totalCryoPreserved) || totalCryoPreserved < 0) {
      toast.error("Total cassettes cryo preserved is missing. Please complete Step 2 first.");
      return;
    }
    if (dispatchedCount > totalCryoPreserved) {
      toast.error(`No of cassettes dispatched cannot be greater than total cassettes cryo preserved (${totalCryoPreserved}).`);
      return;
    }

    const remainingAfterDispatch = totalCryoPreserved - dispatchedCount;

    try {
      if (docFile) {
        await uploadFile(docFile, "transvidan");
      }

      // Finish the 3-step flow by moving forward in the existing backend stage model.
      await dispatch(
        updateTransvidanCase(caseId, {
          total_cassettes_dispatched: dispatchedCount,
          remaining_cassettes_cryo_preserved: remainingAfterDispatch,
          product_retrieval_details: {
            product_retrieval_datetime: joinDateTime(retrievalDate, retrievalTime),
            delivery_hospital_details_demographics: deliveryHospitalDemographics.trim(),
            doctor_details_demographics: doctorDemographics.trim(),
            logistics_details: logisticsDetails.trim(),
          },

          enrollment_step: "product-shipment",
          status: "product-shipment",
        } as any) as any
      );

      // Generate the Product Accountability Record PDF and persist its link on the case.
      try {
        const pdfRes = (await dispatch(generateTransvidanAccountabilityPdf(caseId) as any)) as any;
        const link = pdfRes?.data?.link as string | undefined;
        if (link) {
          await dispatch(updateTransvidanCase(caseId, { accountability_sheet_link: link } as any) as any);
        }
      } catch (e: any) {
        // Don't block the workflow if PDF generation fails
        toast.error(e?.message || "Failed to generate Product Accountability Record PDF");
      }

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
            onClick={() => navigate(`/transvidhan/workflow/sample-received/${caseId}`)}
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
        <ThreeStepHeader current={3} caseId={caseId} caseData={caseData as any} />
      </div>

      <Card className="mx-auto border-primary/10 shadow-sm">
        <CardHeader className="border-b bg-gradient-to-r from-primary/5 to-transparent">
          <CardTitle className="text-lg">Product Retrieval</CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="mb-6">
            <div className="overflow-hidden rounded-xl border bg-gradient-to-r from-primary/5 to-transparent shadow-sm">
              <div className="px-4 py-3 border-b bg-background/60 backdrop-blur">
                <p className="text-sm font-semibold text-foreground">Cassettes Summary</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Quick view of total preserved, dispatched, and remaining cassettes.
                </p>
              </div>

              <div className="p-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-lg border bg-background p-4 shadow-sm">
                    <p className="text-xs text-muted-foreground">Total cryo preserved</p>
                    <p className="mt-1 text-2xl sm:text-3xl font-semibold text-foreground leading-none">
                      {typeof (caseData as any)?.total_cassettes_cryo_preserved === "number"
                        ? (caseData as any).total_cassettes_cryo_preserved
                        : "—"}
                    </p>
                  </div>
                  <div className="rounded-lg border bg-background p-4 shadow-sm">
                    <p className="text-xs text-muted-foreground">Dispatched</p>
                    <p className="mt-1 text-2xl sm:text-3xl font-semibold text-foreground leading-none">
                      {typeof (caseData as any)?.total_cassettes_dispatched === "number"
                        ? (caseData as any).total_cassettes_dispatched
                        : "—"}
                    </p>
                  </div>
                  <div className="rounded-lg border bg-background p-4 shadow-sm">
                    <p className="text-xs text-muted-foreground">Remaining</p>
                    <p className="mt-1 text-2xl sm:text-3xl font-semibold text-foreground leading-none">
                      {typeof (caseData as any)?.remaining_cassettes_cryo_preserved === "number"
                        ? (caseData as any).remaining_cassettes_cryo_preserved
                        : "—"}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="rounded-lg border bg-muted/20 p-4">
              <p className="text-sm font-semibold text-foreground">Dispatch Timeline</p>
              <p className="text-xs text-muted-foreground mt-1">Date and time of product retrieval.</p>
              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label>
                    Date <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    type="date"
                    value={retrievalDate}
                    onChange={(e) => setRetrievalDate(e.target.value)}
                    disabled={detailsLoading || isViewOnly}
                  />
                </div>
                <div className="space-y-2">
                  <Label>
                    Time <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    type="time"
                    value={retrievalTime}
                    onChange={(e) => setRetrievalTime(e.target.value)}
                    disabled={detailsLoading || isViewOnly}
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label>
                    Delivery Hospital details demographics <span className="text-destructive">*</span>
                  </Label>
                  <Textarea
                    value={deliveryHospitalDemographics}
                    onChange={(e) => setDeliveryHospitalDemographics(e.target.value)}
                    rows={4}
                    disabled={detailsLoading || isViewOnly}
                    placeholder="Enter full hospital details (name, location, address, contact, etc.)"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label>
                    Doctor detail demographics <span className="text-destructive">*</span>
                  </Label>
                  <Textarea
                    value={doctorDemographics}
                    onChange={(e) => setDoctorDemographics(e.target.value)}
                    rows={4}
                    disabled={detailsLoading || isViewOnly}
                    placeholder="Enter full doctor details (name, mobile, address, etc.)"
                  />
                </div>
                <div className="space-y-2">
                  <Label>
                    No of cassettes dispatched <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    type="number"
                    value={totalCassettesDispatched}
                    onChange={(e) => setTotalCassettesDispatched(e.target.value)}
                    placeholder="0"
                    disabled={detailsLoading || isViewOnly}
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label>
                    Logistics details <span className="text-destructive">*</span>
                  </Label>
                  <Textarea
                    value={logisticsDetails}
                    onChange={(e) => setLogisticsDetails(e.target.value)}
                    rows={3}
                    disabled={detailsLoading || isViewOnly}
                    placeholder="Courier / tracking / ice packs / box no / remarks"
                  />
                </div>
              </div>
            </div>

            {!isViewOnly ? (
              <div className="flex flex-col sm:flex-row gap-3">
                <Button type="submit" disabled={detailsLoading} className="flex-1 sm:flex-none">
                  <Save className="h-4 w-4 mr-2" />
                  Save
                </Button>
              </div>
            ) : null}
          </form>
        </CardContent>
      </Card>
    </div>
  );
}


