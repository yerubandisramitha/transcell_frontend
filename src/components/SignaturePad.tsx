import { useEffect, useRef, useState } from "react";
import { Canvas as FabricCanvas, PencilBrush } from "fabric";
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
  const fabricCanvasRef = useRef<FabricCanvas | null>(null);
  const [fabricCanvas, setFabricCanvas] = useState<FabricCanvas | null>(null);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>(enabledTabs[0]);
  const [typedName, setTypedName] = useState<string>("");
  const [selectedFont, setSelectedFont] = useState<string>("Dancing Script");
  const [typedSignature, setTypedSignature] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [hasDrawn, setHasDrawn] = useState<boolean>(false);
  const [debugSignature, setDebugSignature] = useState<string | null>(null);

  useEffect(() => {
    if (activeTab !== "draw") {
      // Clean up when switching away from draw tab
      if (fabricCanvasRef.current) {
        fabricCanvasRef.current.dispose();
        fabricCanvasRef.current = null;
        setFabricCanvas(null);
      }
      return;
    }

    if (!canvasRef.current) return;

    // Small delay to ensure canvas is fully rendered and visible
    const initCanvas = () => {
      if (!canvasRef.current) return;

      // Check if canvas is visible (not hidden by TabsContent)
      const canvasElement = canvasRef.current;
      const rect = canvasElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) {
        console.log("Canvas not visible yet, retrying...");
        setTimeout(initCanvas, 100);
        return;
      }

      // Clean up existing canvas if any
      if (fabricCanvasRef.current) {
        fabricCanvasRef.current.dispose();
        fabricCanvasRef.current = null;
      }

      // Reset drawing state
      setHasDrawn(false);

      // Set explicit canvas dimensions
      canvasElement.width = 600;
      canvasElement.height = 200;

      try {
        const canvas = new FabricCanvas(canvasElement, {
          width: 600,
          height: 200,
          backgroundColor: "#ffffff",
        });

        // Create and configure the brush BEFORE enabling drawing mode
        const brush = new PencilBrush(canvas);
        brush.color = "#000000"; // Black color
        brush.width = 5; // Increased width for better visibility
        brush.strokeLineCap = 'round';
        brush.strokeLineJoin = 'round';
        
        // Store paths to ensure they persist
        const savedPaths = new Set<any>();
        
        
        // Override onMouseUp to ensure paths are properly finalized
        const originalOnMouseUp = brush.onMouseUp.bind(brush);
        brush.onMouseUp = function(options: any) {
          console.log('Brush onMouseUp called');
          // Call the original handler to finalize the path
          const result = originalOnMouseUp(options);
          
          // After path is finalized, ensure it's rendered on lower canvas
          // Use a small delay to ensure path is fully created before rendering
          setTimeout(() => {
            // Get all paths and ensure they're properly configured
            const paths = canvas.getObjects().filter((obj: any) => obj.type === 'path');
            paths.forEach((path: any) => {
              // Ensure path is properly configured and added to canvas
              if (!canvas.getObjects().includes(path)) {
                canvas.add(path);
              }
              path.set({
                visible: true,
                opacity: 1,
                selectable: false,
                evented: false,
                stroke: '#000000',
                strokeWidth: 5,
              });
              path.setCoords();
            });
            
            // CRITICAL: Disable drawing mode to commit paths to lower canvas
            // Keep it disabled so paths remain visible - will re-enable on next mouse down
            canvas.isDrawingMode = false;
            
            // Force render on lower canvas - this commits paths to the visible canvas
            canvas.renderAll();
            
            // Don't re-enable drawing mode here - let onMouseDown handle it
            // This ensures paths stay visible until user starts drawing again
            console.log('Brush onMouseUp - paths committed to lower canvas, drawing mode disabled');
          }, 150);
          
          return result;
        };
        
        // Override onMouseDown to ensure existing paths are preserved when starting new drawing
        const originalOnMouseDown = brush.onMouseDown.bind(brush);
        brush.onMouseDown = function(point: any, options: any) {
          // Ensure drawing mode is enabled and brush is set (safety check)
          if (!canvas.isDrawingMode) {
            canvas.isDrawingMode = true;
            canvas.freeDrawingBrush = brush;
          }
          if (!canvas.freeDrawingBrush) {
            canvas.freeDrawingBrush = brush;
          }
          
          // Before starting new drawing, ensure all existing paths are saved and visible
          const existingPaths = canvas.getObjects().filter((obj: any) => obj.type === 'path');
          existingPaths.forEach((path: any) => {
            savedPaths.add(path);
            path.set({
              visible: true,
              opacity: 1,
            });
          });
          
          // Ensure paths are rendered before starting new drawing
          canvas.renderAll();
          
          // Call original handler
          return originalOnMouseDown(point, options);
        };
        
        // Set the brush on the canvas
        canvas.freeDrawingBrush = brush;
        
        // Verify brush is set
        if (!canvas.freeDrawingBrush) {
          console.error("Failed to set freeDrawingBrush");
          throw new Error("Failed to initialize drawing brush");
        }
        
        // Configure canvas to ensure paths are rendered on lower canvas
        // This is critical for paths to be visible when drawing mode is enabled
        canvas.preserveObjectStacking = true;
        
        // NOW enable drawing mode
        canvas.isDrawingMode = true;
        
        // Double-check drawing mode is enabled
        if (!canvas.isDrawingMode) {
          console.error("Failed to enable drawing mode");
          throw new Error("Failed to enable drawing mode");
        }

        // Ensure canvas is interactive
        canvas.selection = false;
        canvas.defaultCursor = 'crosshair';
        
        // Add a mechanism to ensure paths stay visible
        // This function will be called to ensure all paths are rendered on lower canvas
        const ensurePathsRendered = () => {
          const paths = canvas.getObjects().filter((obj: any) => obj.type === 'path');
          if (paths.length > 0) {
            // Temporarily disable drawing mode to ensure paths are on lower canvas
            const wasDrawingMode = canvas.isDrawingMode;
            if (wasDrawingMode) {
              canvas.isDrawingMode = false;
            }
            
            // Ensure all paths are visible
            paths.forEach((path: any) => {
              path.set({ visible: true, opacity: 1 });
            });
            
            // Render to commit paths to lower canvas
            canvas.renderAll();
            
            // Re-enable drawing mode if it was enabled
            if (wasDrawingMode) {
              canvas.isDrawingMode = true;
              canvas.freeDrawingBrush = brush;
            }
          }
        };
        
        // Listen for path creation - this is the key event that fires when a path is completed
        canvas.on('path:created', (e: any) => {
          const path = e.path;
          console.log('Path created event fired', path);
          
          if (path) {
            // Add to saved paths set
            savedPaths.add(path);
            
            // Configure the path to ensure it's visible and persistent
            path.set({
              stroke: '#000000',
              strokeWidth: 5,
              fill: '',
              strokeLineCap: 'round',
              strokeLineJoin: 'round',
              selectable: false,
              evented: false,
              excludeFromExport: false,
              visible: true,
              opacity: 1,
            });
            
            // Force path coordinates to be updated
            path.setCoords();
            
            console.log('Path configured, objects count:', canvas.getObjects().length);
            
            // CRITICAL: Temporarily disable drawing mode to force paths to render on lower canvas
            // When isDrawingMode is true, Fabric.js uses upper canvas for brush preview
            // We need to disable it so paths render on the lower canvas where they're visible
            // Then re-enable it so user can continue drawing
            setTimeout(() => {
              // Ensure path is explicitly added to canvas (Fabric.js should do this, but ensure it)
              const objects = canvas.getObjects();
              if (!objects.includes(path)) {
                canvas.add(path);
              }
              
              // Ensure all paths are visible and properly configured
              const allPaths = canvas.getObjects().filter((obj: any) => obj.type === 'path');
              allPaths.forEach((p: any) => {
                p.set({ 
                  visible: true, 
                  opacity: 1,
                  stroke: '#000000',
                  strokeWidth: 5,
                });
                p.setCoords();
              });
              
              // CRITICAL: Disable drawing mode to commit paths to lower canvas
              // Keep it disabled so paths remain visible - will re-enable on next mouse down
              canvas.isDrawingMode = false;
              
              // Force immediate render with drawing mode disabled - this commits paths to visible canvas
              canvas.renderAll();
              
              // Don't re-enable drawing mode here - let onMouseDown handle it
              // This ensures paths stay visible until user starts drawing again
              console.log('Rendered with drawing mode disabled, paths count:', canvas.getObjects().filter((obj: any) => obj.type === 'path').length);
              
              setHasDrawn(true);
            }, 100);
          }
        });
        
        // Listen for mouse:down on canvas to re-enable drawing mode
        canvas.on('mouse:down', () => {
          if (!canvas.isDrawingMode) {
            canvas.isDrawingMode = true;
            // Ensure brush is still set
            if (!canvas.freeDrawingBrush) {
              canvas.freeDrawingBrush = brush;
            }
            console.log('Re-enabled drawing mode on canvas mouse:down');
          }
        });
        
        // Listen for when objects are added to ensure paths are configured immediately
        canvas.on('object:added', (e: any) => {
          const obj = e.target;
          if (obj && obj.type === 'path') {
            console.log('Object added event - path detected');
            savedPaths.add(obj);
            
            obj.set({
              stroke: '#000000',
              strokeWidth: 5,
              fill: '',
              strokeLineCap: 'round',
              strokeLineJoin: 'round',
              selectable: false,
              evented: false,
              excludeFromExport: false,
              visible: true,
              opacity: 1,
            });
            obj.setCoords();
            
            // Disable drawing mode to render on lower canvas
            // Keep it disabled so paths remain visible - will re-enable on next mouse down
            setTimeout(() => {
              canvas.isDrawingMode = false;
              canvas.renderAll();
              // Don't re-enable drawing mode here - let onMouseDown handle it
            }, 100);
          }
        });
        
        // Also listen for mouse up to ensure paths are finalized and rendered
        // Sometimes path:created might not fire if the path is too short
        canvas.on('mouse:up', () => {
          console.log('Mouse up event fired');
          
          // Small delay to ensure path is fully created by Fabric.js
          setTimeout(() => {
            const objects = canvas.getObjects();
            const paths = objects.filter((obj: any) => obj.type === 'path');
            
            console.log('Mouse up - paths count:', paths.length, 'saved paths:', savedPaths.size);
            
            if (paths.length > 0) {
              // Ensure all paths are properly configured and on canvas
              paths.forEach((path: any, index: number) => {
                savedPaths.add(path);
                
                // Ensure path is on canvas
                if (!objects.includes(path)) {
                  canvas.add(path);
                }
                
                path.set({
                  stroke: '#000000',
                  strokeWidth: 5,
                  fill: '',
                  strokeLineCap: 'round',
                  strokeLineJoin: 'round',
                  selectable: false,
                  evented: false,
                  excludeFromExport: false,
                  visible: true,
                  opacity: 1,
                });
                path.setCoords();
                console.log(`Path ${index}: visible=${path.visible}, opacity=${path.opacity}, hasPath=${!!path.path}`);
              });
              
              // CRITICAL: Disable drawing mode to commit paths to lower canvas
              // Keep it disabled so paths remain visible - will re-enable on next mouse down
              canvas.isDrawingMode = false;
              
              // Force render on lower canvas - this commits paths to visible canvas
              canvas.renderAll();
              
              // Don't re-enable drawing mode here - let onMouseDown handle it
              // This ensures paths stay visible until user starts drawing again
              console.log('Rendered after mouse up, paths:', canvas.getObjects().filter((obj: any) => obj.type === 'path').length);
              
              setHasDrawn(true);
            }
          }, 200);
        });
        
        
        // Force initial render
        canvas.renderAll();

        fabricCanvasRef.current = canvas;
        setFabricCanvas(canvas);
        
        console.log("Canvas initialized successfully", {
          isDrawingMode: canvas.isDrawingMode,
          hasBrush: !!canvas.freeDrawingBrush,
          brushColor: canvas.freeDrawingBrush?.color,
          brushWidth: canvas.freeDrawingBrush?.width
        });
      } catch (error) {
        console.error("Error initializing canvas:", error);
        toast.error("Failed to initialize signature pad");
      }
    };

    // Use a longer delay to ensure DOM is ready and tab is visible
    // TabsContent might need time to show the content
    const timeoutId = setTimeout(() => {
      requestAnimationFrame(() => {
        requestAnimationFrame(initCanvas);
      });
    }, 200);

    return () => {
      clearTimeout(timeoutId);
      if (fabricCanvasRef.current) {
        fabricCanvasRef.current.dispose();
        fabricCanvasRef.current = null;
        setFabricCanvas(null);
      }
    };
  }, [activeTab]);

  const handleClear = () => {
    const canvas = fabricCanvasRef.current || fabricCanvas;
    if (!canvas || activeTab !== "draw") return;
    canvas.clear();
    canvas.backgroundColor = "#ffffff";
    canvas.renderAll();
    setHasDrawn(false);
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
    if (activeTab === "draw") {
      const canvas = fabricCanvasRef.current || fabricCanvas;
      if (!canvas) {
        toast.error("Please draw a signature first");
        return;
      }
      
      // Check if there are any objects (drawings) on the canvas
      const objects = canvas.getObjects();
      console.log("Canvas objects:", objects.length, "Has drawn:", hasDrawn);
      
      // Check both: if we've tracked drawing AND if there are objects
      if (!hasDrawn && objects.length === 0) {
        toast.error("Please draw a signature first");
        return;
      }
      
      // Even if hasDrawn is true, double-check by comparing canvas to blank
      // Get the current canvas data
      const dataUrl = canvas.toDataURL({
        format: "png",
        quality: 1,
        multiplier: 1,
      });
      
      // Create a blank canvas to compare
      const blankCanvas = document.createElement('canvas');
      blankCanvas.width = 600;
      blankCanvas.height = 200;
      const blankCtx = blankCanvas.getContext('2d');
      if (blankCtx) {
        blankCtx.fillStyle = '#ffffff';
        blankCtx.fillRect(0, 0, 600, 200);
        const blankDataUrl = blankCanvas.toDataURL('png');
        
        // If the canvas is the same as blank, no signature was drawn
        if (dataUrl === blankDataUrl && objects.length === 0) {
          toast.error("Please draw a signature first");
          return;
        }
      }
      
      console.log("signature dataUrl1", dataUrl, "Objects count:", objects.length);
      
      // Save to localStorage for debugging
      try {
        localStorage.setItem('signaturePad_lastSaved', dataUrl);
        localStorage.setItem('signaturePad_lastSaved_time', new Date().toISOString());
        console.log("Saved signature to localStorage on save button click");
      } catch (error) {
        console.error("Error saving to localStorage:", error);
      }
      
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
          <div 
            className="border-2 border-border rounded-lg overflow-hidden bg-white" 
            style={{ 
              touchAction: 'none',
              position: 'relative',
              width: '100%',
              maxWidth: '600px'
            }}
          >
            <canvas 
              ref={canvasRef} 
              width={600}
              height={200}
              style={{ 
                display: 'block',
                cursor: 'crosshair',
                touchAction: 'none',
                width: '100%',
                maxWidth: '600px',
                backgroundColor: '#ffffff'
              }}
            />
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
            <Button 
              onClick={() => {
                const saved = localStorage.getItem('signaturePad_lastSaved');
                if (saved) {
                  setDebugSignature(saved);
                  console.log("Loaded from localStorage, length:", saved.length);
                } else {
                  console.log("No saved signature in localStorage");
                  toast.info("No saved signature found in localStorage");
                }
              }} 
              variant="outline" 
              size="sm"
            >
              Load from Storage
            </Button>
          </div>
          {debugSignature && (
            <div className="border-2 border-blue-500 rounded-lg p-4 bg-gray-50">
              <p className="text-sm font-semibold mb-2">Debug: Last Saved Signature (from localStorage):</p>
              <img 
                src={debugSignature} 
                alt="Debug signature" 
                className="border rounded max-w-full"
                style={{ maxHeight: '200px' }}
              />
              <p className="text-xs text-muted-foreground mt-2">
                Size: {debugSignature.length} characters
              </p>
            </div>
          )}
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
