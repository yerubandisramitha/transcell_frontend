import { useEffect } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Edit, Loader2 } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import type { RootState, AppDispatch } from "@/redux/store";
import { getMesenCollection } from "@/redux/Action/action";
import type { MesenCollection } from "@/services/types/mesen";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

function formatAddress(a: any) {
  if (!a) return "—";
  const parts = [a.street_no, a.block, a.area, a.city, a.state, a.pincode].filter(Boolean);
  return parts.length ? parts.join(", ") : "—";
}

function isMinus80Chain(s: MesenCollection): boolean {
  if (s.cell_condition === "minus_80_celsius") return true;
  if (s.cell_condition === "2_8_celsius") return false;
  return !!(s.recipient_name?.trim() || s.recipient_contact?.trim());
}

function cellConditionLabel(s: MesenCollection): string {
  if (s.cell_condition === "minus_80_celsius") return "−80 °C";
  if (s.cell_condition === "2_8_celsius") return "2–8 °C";
  return isMinus80Chain(s) ? "−80 °C" : "2–8 °C";
}

export default function MesenView() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const { selected, detailsLoading } = useSelector((state: RootState) => state.mesen);

  useEffect(() => {
    if (id) dispatch(getMesenCollection(id));
  }, [dispatch, id]);

  if (detailsLoading || !id) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!selected) {
    return (
      <div className="min-h-screen p-8">
        <p className="text-muted-foreground">Record not found.</p>
        <Button variant="link" onClick={() => navigate("/transvidhan/mesen")}>Back to list</Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-3 sm:p-4 lg:p-8 space-y-4 sm:space-y-6 animate-fade-in">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild><Link to="/transvidhan" className="text-xs sm:text-sm">TransVidhan</Link></BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink asChild><Link to="/transvidhan/mesen" className="text-xs sm:text-sm">Cell</Link></BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage className="text-xs sm:text-sm">View</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex items-center justify-between gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate("/transvidhan/mesen")} className="h-8 w-8 sm:h-10 sm:w-10">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-lg sm:text-2xl font-bold flex-1">Cell Record</h1>
        <Button variant="outline" size="sm" onClick={() => navigate(`/transvidhan/mesen/edit/${id}`)}>
          <Edit className="h-4 w-4 mr-1" /> Edit
        </Button>
      </div>

      <Card>
        <CardHeader className="border-b">
          <CardTitle className="text-base">Cell condition & dispatch</CardTitle>
        </CardHeader>
        <CardContent className="pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-muted-foreground">Cell condition</p>
            <p className="font-medium">{cellConditionLabel(selected)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Mode of dispatch</p>
            <p className="font-medium">{selected.mode_of_dispatch ?? "—"}</p>
          </div>
        </CardContent>
      </Card>

      {!isMinus80Chain(selected) && (
        <>
          <Card>
            <CardHeader className="border-b">
              <CardTitle className="text-base">Patient Demographics</CardTitle>
            </CardHeader>
            <CardContent className="pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div><p className="text-xs text-muted-foreground">Patient Name</p><p className="font-medium">{selected.patient_name ?? "—"}</p></div>
              <div><p className="text-xs text-muted-foreground">Attender Name</p><p className="font-medium">{selected.attender_name ?? "—"}</p></div>
              <div><p className="text-xs text-muted-foreground">Age</p><p className="font-medium">{selected.age != null ? String(selected.age) : "—"}</p></div>
              <div><p className="text-xs text-muted-foreground">Gender</p><p className="font-medium">{selected.gender ?? "—"}</p></div>
              <div><p className="text-xs text-muted-foreground">Contact Number</p><p className="font-medium">{selected.contact_number ?? "—"}</p></div>
              <div className="sm:col-span-2"><p className="text-xs text-muted-foreground">Address</p><p className="font-medium">{formatAddress(selected.address)}</p></div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b">
              <CardTitle className="text-base">Hospital Details</CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div><p className="text-xs text-muted-foreground">Doctor Name</p><p className="font-medium">{selected.doctor_name ?? "—"}</p></div>
                <div><p className="text-xs text-muted-foreground">Hospital Name</p><p className="font-medium">{selected.hospital_name ?? "—"}</p></div>
                <div className="sm:col-span-2"><p className="text-xs text-muted-foreground">Hospital Address</p><p className="font-medium">{formatAddress(selected.hospital_address)}</p></div>
                <div><p className="text-xs text-muted-foreground">Contact No</p><p className="font-medium">{selected.hospital_contact_no ?? "—"}</p></div>
              </div>
              <div><p className="text-xs text-muted-foreground">Diagnosis</p><p className="font-medium whitespace-pre-wrap">{selected.diagnosis ?? "—"}</p></div>
            </CardContent>
          </Card>
        </>
      )}

      {isMinus80Chain(selected) && (
        <Card>
          <CardHeader className="border-b">
            <CardTitle className="text-base">Recipient details</CardTitle>
          </CardHeader>
          <CardContent className="pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div><p className="text-xs text-muted-foreground">Recipient name</p><p className="font-medium">{selected.recipient_name ?? "—"}</p></div>
            <div><p className="text-xs text-muted-foreground">Recipient contact</p><p className="font-medium">{selected.recipient_contact ?? "—"}</p></div>
            <div className="sm:col-span-2"><p className="text-xs text-muted-foreground">Recipient address</p><p className="font-medium">{formatAddress(selected.recipient_address)}</p></div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="border-b">
          <CardTitle className="text-base">Cells, billing & dispatch</CardTitle>
        </CardHeader>
        <CardContent className="pt-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div><p className="text-xs text-muted-foreground">Source of Cells</p><p className="font-medium">{selected.source_of_cells ?? "—"}</p></div>
            <div><p className="text-xs text-muted-foreground">Type of Cells</p><p className="font-medium">{selected.type_of_cells ?? "—"}</p></div>
            <div><p className="text-xs text-muted-foreground">Cost Per 1 Million cells</p><p className="font-medium">{selected.cost_per_one_million_cells != null ? `₹${Number(selected.cost_per_one_million_cells).toLocaleString()}` : "—"}</p></div>
            <div><p className="text-xs text-muted-foreground">No of Million Cells Required</p><p className="font-medium">{selected.no_of_million_cells_required ?? "—"}</p></div>
            <div><p className="text-xs text-muted-foreground">Total Cells</p><p className="font-medium">{selected.total_cells ?? "—"}</p></div>
            <div><p className="text-xs text-muted-foreground">Cost</p><p className="font-medium">{selected.cost != null ? `₹${Number(selected.cost).toLocaleString()}` : "—"}</p></div>
            <div><p className="text-xs text-muted-foreground">Mode of payment</p><p className="font-medium">{selected.mode_of_payment ?? "—"}</p></div>
            <div><p className="text-xs text-muted-foreground">Date of dispatch</p><p className="font-medium">{selected.date_of_dispatch ?? "—"}</p></div>
          </div>
          {selected.mode_of_payment === "ONLINE" && (
            <div className="rounded-md border p-3 space-y-2">
              <p className="text-xs text-muted-foreground">Transaction ID</p>
              <p className="font-medium">{selected.payment_transaction_id ?? "—"}</p>
              {selected.payment_transaction_datetime && (
                <>
                  <p className="text-xs text-muted-foreground">Date & Time</p>
                  <p className="font-medium">{new Date(selected.payment_transaction_datetime).toLocaleString()}</p>
                </>
              )}
              {selected.payment_receipt_link && (
                <a href={selected.payment_receipt_link} target="_blank" rel="noopener noreferrer" className="text-primary text-sm underline">View receipt</a>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
