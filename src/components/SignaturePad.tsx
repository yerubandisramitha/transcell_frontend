import { useEffect, useRef, useState } from "react";
import { Canvas as FabricCanvas } from "fabric";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Upload, Pencil, Eraser, Save, Type } from "lucide-react";
import { toast } from "sonner";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { uploadBase64 } from "@/services/api/fileUpload";

interface SignaturePadProps {
  onSignatureSave?: (dataUrl: string) => void;
  enabledTabs?: ("draw" | "type" | "upload")[];
}

const SIGNATURE_FONTS = [
  { name: "Dancing Script", label: "Script" },
  { name: "Allura", label: "Elegant" },
  { name: "Pinyon Script", label: "Professional" },
  { name: "Great Vibes", label: "Stylish" },
  { name: "Libre Baskerville", label: "Formal" },
  { name: "Satisfy", label: "Casual" },
];

export const SignaturePad = ({ onSignatureSave, enabledTabs = ["draw", "type", "upload"] }: SignaturePadProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const typeCanvasRef = useRef<HTMLCanvasElement>(null);
  const [fabricCanvas, setFabricCanvas] = useState<FabricCanvas | null>(null);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>(enabledTabs[0]);
  const [typedName, setTypedName] = useState<string>("");
  const [selectedFont, setSelectedFont] = useState<string>("Dancing Script");
  const [typedSignature, setTypedSignature] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState<boolean>(false);

  useEffect(() => {
    if (!canvasRef.current || activeTab !== "draw") return;

    const canvas = new FabricCanvas(canvasRef.current, {
      width: 600,
      height: 200,
      backgroundColor: "#ffffff",
    });

    // Enable drawing mode first to create the freeDrawingBrush
    canvas.isDrawingMode = true;
    
    // Now configure the brush properties
    if (canvas.freeDrawingBrush) {
      canvas.freeDrawingBrush.color = "#000000";
      canvas.freeDrawingBrush.width = 2;
    }

    setFabricCanvas(canvas);

    return () => {
      canvas.dispose();
    };
  }, [activeTab]);

  const handleClear = () => {
    if (!fabricCanvas || activeTab !== "draw") return;
    fabricCanvas.clear();
    fabricCanvas.backgroundColor = "#ffffff";
    fabricCanvas.renderAll();
    toast.success("Signature cleared");
  };

  const generateTypedSignature = () => {
    if (!typeCanvasRef.current || !typedName.trim()) {
      toast.error("Please enter your name");
      return;
    }

    const canvas = typeCanvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Set canvas size
    canvas.width = 600;
    canvas.height = 200;

    // Clear canvas
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw signature text
    ctx.fillStyle = "#000000";
    const fontFamily = selectedFont === "Libre Baskerville" 
      ? `48px "${selectedFont}", serif` 
      : `48px "${selectedFont}", cursive`;
    ctx.font = fontFamily;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(typedName, canvas.width / 2, canvas.height / 2);

    const dataUrl = canvas.toDataURL("png");
    console.log("signature dataUrl4", dataUrl);
    setTypedSignature(dataUrl);
    toast.success("Signature generated");
  };

  const handleSave = async () => {
    if (activeTab === "draw" && fabricCanvas) {
      const dataUrl = fabricCanvas.toDataURL({
        format: "png",
        quality: 1,
        multiplier: 1,
      });
      console.log("signature dataUrl1", dataUrl);
      onSignatureSave?.(dataUrl);
      toast.success("Signature saved successfully");
    } else if (activeTab === "upload" && uploadedImage) {
      try {
        setIsUploading(true);
        const filename = `signature_${Date.now()}.png`;
        const link = await uploadBase64(uploadedImage, filename, "SCELLCARE");
        console.log("signature uploaded link", link);
        onSignatureSave?.(link);
        toast.success("Signature saved successfully");
      } catch (error: any) {
        console.error("Upload error:", error);
        toast.error(error.message || "Failed to upload signature");
      } finally {
        setIsUploading(false);
      }
    } else if (activeTab === "type" && typedSignature) {
      try {
        setIsUploading(true);
        const filename = `signature_${Date.now()}.png`;
        const link = await uploadBase64(typedSignature, filename, "SCELLCARE");
        console.log("signature uploaded link", link);
        onSignatureSave?.(link);
        toast.success("Signature saved successfully");
      } catch (error: any) {
        console.error("Upload error:", error);
        toast.error(error.message || "Failed to upload signature");
      } finally {
        setIsUploading(false);
      }
    } else {
      toast.error("Please create a signature first");
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith("image/")) {
        toast.error("Please upload an image file");
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        setUploadedImage(dataUrl);
        toast.success("Signature uploaded");
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="space-y-4">
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className={`grid w-full grid-cols-${enabledTabs.length}`}>
          {enabledTabs.includes("draw") && (
            <TabsTrigger value="draw" className="flex items-center gap-2">
              <Pencil className="h-4 w-4" />
              Draw
            </TabsTrigger>
          )}
          {enabledTabs.includes("type") && (
            <TabsTrigger value="type" className="flex items-center gap-2">
              <Type className="h-4 w-4" />
              Type
            </TabsTrigger>
          )}
          {enabledTabs.includes("upload") && (
            <TabsTrigger value="upload" className="flex items-center gap-2">
              <Upload className="h-4 w-4" />
              Upload
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="draw" className="space-y-4">
          <div className="border-2 border-border rounded-lg overflow-hidden bg-white">
            <canvas ref={canvasRef} className="w-full" />
          </div>
          <div className="flex gap-2">
            <Button onClick={handleClear} variant="outline" size="sm">
              <Eraser className="h-4 w-4 mr-2" />
              Clear
            </Button>
            <Button onClick={handleSave} size="sm">
              <Save className="h-4 w-4 mr-2" />
              Save Signature
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="type" className="space-y-4">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="typed-name">Type Your Name</Label>
              <Input
                id="typed-name"
                type="text"
                placeholder="Enter your name"
                value={typedName}
                onChange={(e) => setTypedName(e.target.value)}
              />
            </div>

            {typedName && (
              <>
                <div className="space-y-2">
                  <Label>Choose Your Signature Style</Label>
                  <RadioGroup value={selectedFont} onValueChange={setSelectedFont}>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      {SIGNATURE_FONTS.map((font) => (
                        <div key={font.name} className="relative">
                          <RadioGroupItem
                            value={font.name}
                            id={font.name}
                            className="peer sr-only"
                          />
                          <Label
                            htmlFor={font.name}
                            className="flex flex-col items-center justify-center rounded-lg border-2 border-muted bg-white p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer transition-all"
                          >
                            <div
                              className="text-2xl mb-2"
                              style={{ 
                                fontFamily: font.name === "Libre Baskerville" 
                                  ? `"${font.name}", serif` 
                                  : `"${font.name}", cursive` 
                              }}
                            >
                              {typedName}
                            </div>
                            <span className="text-xs text-muted-foreground">
                              {font.label}
                            </span>
                          </Label>
                        </div>
                      ))}
                    </div>
                  </RadioGroup>
                </div>

                <Button onClick={generateTypedSignature} type="button" size="sm" className="w-full">
                  Generate Signature
                </Button>
              </>
            )}

            {typedSignature && (
              <div className="border-2 border-border rounded-lg p-4 bg-white">
                <img
                  src={typedSignature}
                  alt="Generated signature"
                  className="max-h-48 mx-auto"
                />
              </div>
            )}

            {typedSignature && (
              <Button onClick={handleSave} size="sm" className="w-full" disabled={isUploading}>
                <Save className="h-4 w-4 mr-2" />
                {isUploading ? "Uploading..." : "Save Signature"}
              </Button>
            )}
          </div>
          <canvas ref={typeCanvasRef} className="hidden" />
        </TabsContent>

        <TabsContent value="upload" className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="signature-upload">Upload Signature Image</Label>
            <Input
              id="signature-upload"
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
            />
          </div>
          {uploadedImage && (
            <div className="border-2 border-border rounded-lg p-4 bg-white">
              <img
                src={uploadedImage}
                alt="Uploaded signature"
                className="max-h-48 mx-auto"
              />
            </div>
          )}
          {uploadedImage && (
            <Button onClick={handleSave} size="sm" disabled={isUploading}>
              <Save className="h-4 w-4 mr-2" />
              {isUploading ? "Uploading..." : "Save Signature"}
            </Button>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};
