import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SignaturePad } from "@/components/SignaturePad";

export default function InformedConsentForm() {
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [mobileNo, setMobileNo] = useState("");
  const [signature, setSignature] = useState("");

  const handleSignatureSave = (dataUrl: string) => {
    setSignature(dataUrl);
  };

  return (
    <Card>
      <CardHeader className="text-center border-b bg-primary/15">
        <CardTitle className="text-primary text-xl font-bold underline">
          INFORMED CONSENT FORM
        </CardTitle>
      </CardHeader>
      <CardContent className="p-6 space-y-6 bg-primary/10">
        {/* Header Info */}
        <div className="grid grid-cols-3 gap-4 pb-4 border-b">
          <div className="space-y-2">
            <Label htmlFor="name">Name:</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter name"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="date">Date:</Label>
            <Input
              id="date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="mobileNo">Mobile No:</Label>
            <Input
              id="mobileNo"
              value={mobileNo}
              onChange={(e) => setMobileNo(e.target.value)}
              placeholder="Enter mobile number"
            />
          </div>
        </div>

        {/* Consent Text */}
        <div className="space-y-4 text-sm">
          <p>
            I, <Input className="inline-block w-48 mx-2 h-8" value={name} onChange={(e) => setName(e.target.value)} placeholder="Enter name" /> (Client's name) aged (hereinafter mentioned as "I" or "Me"), referred by Dr. 
            <Input className="inline-block w-48 mx-2 h-8" placeholder="Doctor name" />, 
            hereby authorize Transcell Oncologies Private Limited (hereinafter referred to as the "Company") to process the sample for 
            HSCT Cryopreservation which will be referred to as "Service".
          </p>

          <p className="font-medium">
            By signing this declaration of consent, I acknowledge that I have read and understood all the terms stated herein below:
          </p>

          <ol className="list-decimal list-inside space-y-3 pl-4">
            <li>
              The transplant physician has fully and clearly explained the benefits and limitations of the Service provided by the Company. 
              I have been informed, and I have had the opportunity to discuss my questions or concerns with the Service provided by the Company. 
              I hereby agree to submit the sample for the process as recommended by my transplant physician.
            </li>
            <li>
              I shall not hold the Company responsible or liable for the sample for any shortcoming during the course of Service. All such decisions 
              shall be solely based on the medical information provided by my transplant physician and me.
            </li>
            <li>
              I understand that though the Service provides generally accurate results, several sources of errors are possible, that can contribute 
              to the health condition and how they are collected, packed, and transported to the Company.
            </li>
            <li>
              I understand that the Company is not a specimen banking facility; therefore, the sample shall be discarded after storage period and 
              that instructions for its return and shall not be available in the future.
            </li>
            <li>
              I understand that my data, including but not limited to my name, age, address, symptoms, descriptions, etc. in possession of the Company, 
              is in safe custody and an encrypted form, and I hereby provide my consent to the Company for such data storage purpose.
            </li>
            <li>
              I understand that the Company shall not disclose or hand over the sample/data to anyone other than me unless required by law or expressly 
              authorized by me.
            </li>
            <li>
              I herein agree that I retain a copy of this consent form for any future use that may arise.
            </li>
          </ol>

          <p className="mt-6">
            I hereby give my free consent to the Company to proceed with the Service for the sample provided.
          </p>
        </div>

        {/* Signature Section */}
        <div className="space-y-2 pt-4 border-t">
          <Label>Signature of the Client/Guardian in case of a minor:</Label>
          <SignaturePad onSignatureSave={handleSignatureSave} enabledTabs={["type", "upload"]} />
          {signature && (
            <div className="mt-4">
              <p className="text-sm text-muted-foreground mb-2">Saved Signature:</p>
              <img src={signature} alt="Signature" className="border rounded-lg max-w-xs" />
            </div>
          )}
        </div>

        {/* Footer Note */}
        <div className="pt-4 border-t text-xs text-muted-foreground space-y-2">
          <p className="font-medium">
            Service Note: Hematopoietic Stem Cell Transplantation (HSCT) is required for clients with a particular disease(s).
          </p>
          <p>
            Hematopoietic stem cell (HSC) supplies are either enriched or depleted for particular cell populations. After this procedure, 
            HSCs were given back to the patient for transplantation or cryopreservation, based on the Client and transplant physician request 
            and confirmation.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
