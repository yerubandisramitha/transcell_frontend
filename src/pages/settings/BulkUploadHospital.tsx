import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Upload, FileSpreadsheet, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";

export default function BulkUploadHospital() {
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleUpload = () => {
    if (file) {
      toast.success("Hospital data uploaded successfully!");
      navigate("/settings/hospitals");
    }
  };

  return (
    <div className="p-4 lg:p-8 space-y-6 animate-fade-in">
      {/* Breadcrumb */}
      <div className="text-sm text-muted-foreground">
        <button onClick={() => navigate("/settings")} className="hover:text-foreground">
          Settings
        </button>
        {" > "}
        <button onClick={() => navigate("/settings/hospitals")} className="hover:text-foreground">
          Hospitals
        </button>
        {" > "}
        <span className="text-foreground font-medium">Bulk Upload</span>
      </div>

      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate("/settings/hospitals")}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Bulk Upload Hospitals</h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-1">
            Upload multiple hospital records at once using CSV or Excel
          </p>
        </div>
      </div>

      {/* Upload Card */}
      <Card>
        <CardHeader>
          <CardTitle>Upload File</CardTitle>
          <CardDescription>Select a CSV or Excel file containing hospital information</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-8 text-center hover:border-primary/50 transition-colors">
            <div className="flex flex-col items-center gap-4">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center">
                <Upload className="h-8 w-8 text-primary" />
              </div>
              <div>
                <p className="text-base font-medium text-foreground mb-1">
                  {file ? file.name : "Choose a file or drag & drop it here"}
                </p>
                <p className="text-sm text-muted-foreground">CSV or Excel format, up to 10MB</p>
              </div>
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={handleFileChange}
                className="hidden"
                id="file-upload"
              />
              <label htmlFor="file-upload">
                <Button variant="outline" type="button" asChild>
                  <span className="cursor-pointer">
                    <FileSpreadsheet className="h-4 w-4 mr-2" />
                    Browse Files
                  </span>
                </Button>
              </label>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Instructions Card */}
      <Card>
        <CardHeader>
          <CardTitle>Instructions</CardTitle>
          <CardDescription>Follow these guidelines for successful upload</CardDescription>
        </CardHeader>
        <CardContent>
          <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground">
            <li>Download the template file and fill in hospital information</li>
            <li>Include all required fields: Name, Registration Number, Type, Phone, Email, City, State</li>
            <li>Optional fields: Alternate Phone, Website, Fax, Emergency Contact, Address Details, Beds, Departments, etc.</li>
            <li>For facilities (Ambulance, Blood Bank, etc.), use TRUE/FALSE or YES/NO</li>
            <li>Use comma-separated values for multiple departments or accreditations</li>
            <li>Ensure phone numbers include country code (e.g., +91 for India)</li>
            <li>Hospital type should be one of: Government, Private, Multi-Specialty, Super-Specialty, Teaching, Charitable</li>
            <li>Date format should be YYYY-MM-DD (e.g., 2001-05-15)</li>
            <li>Maximum file size: 10MB</li>
            <li>Accepted formats: CSV (.csv), Excel (.xlsx, .xls)</li>
          </ol>
        </CardContent>
      </Card>

      {/* Template Download Card */}
      <Card>
        <CardHeader>
          <CardTitle>Download Template</CardTitle>
          <CardDescription>Get the standard template with all required fields</CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" className="w-full sm:w-auto">
            <Download className="h-4 w-4 mr-2" />
            Download Hospital Template (CSV)
          </Button>
        </CardContent>
      </Card>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row justify-end gap-3">
        <Button variant="outline" onClick={() => navigate("/settings/hospitals")} className="w-full sm:w-auto">
          Cancel
        </Button>
        <Button onClick={handleUpload} disabled={!file} className="w-full sm:w-auto">
          <Upload className="h-4 w-4 mr-2" />
          Upload Hospital Data
        </Button>
      </div>
    </div>
  );
}
