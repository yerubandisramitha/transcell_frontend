import { useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "@/redux/store";
import { getTransvidanCase, updateTransvidanCase } from "@/redux/Action/action";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import PatientEnrollmentForm from "./PatientEnrollment";

export default function PatientEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const { selected: caseData, detailsLoading } = useSelector(
    (state: RootState) => state.transvidan
  );

  useEffect(() => {
    if (id) {
      dispatch(getTransvidanCase(id));
    }
  }, [dispatch, id]);

  const handleSave = async (formData: any) => {
    if (!id || !caseData) return;
    
    try {
      await dispatch(updateTransvidanCase(id, formData));
      navigate(`/transvidhan/case-view/${id}`);
    } catch (error: any) {
      console.error("Failed to update patient:", error);
    }
  };

  return (
    <div className="min-h-screen p-4 lg:p-8 space-y-6 animate-fade-in">
      {/* Breadcrumb */}
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/transvidhan">TransVidhan</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Edit Patient Details</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" onClick={() => navigate(`/transvidhan/case-view/${id}`)}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Edit Patient Details</h1>
          <p className="text-sm text-muted-foreground mt-1">Case ID: {id}</p>
        </div>
      </div>

      {/* Patient Enrollment Form */}
      <PatientEnrollmentForm 
        editMode={true}
        caseData={caseData}
        onSave={handleSave}
        loading={detailsLoading}
      />
    </div>
  );
}
