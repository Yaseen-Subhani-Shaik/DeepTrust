import { useState, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import AppNav from "@/components/AppNav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { Upload, FileVideo, Image as ImageIcon, CheckCircle, AlertTriangle, Loader2 } from "lucide-react";

interface AnalysisResult {
  is_deepfake: boolean;
  confidence: number;
  details: {
    frames_analyzed: number;
    model: string;
    processing_time_ms: number;
    ai_reasoning?: string;
  };
}

const ACCEPTED_VIDEO = ["video/mp4"];
const ACCEPTED_IMAGE = ["image/jpeg", "image/png", "image/webp"];
const ALL_ACCEPTED = [...ACCEPTED_VIDEO, ...ACCEPTED_IMAGE];
const ACCEPT_STRING = "video/mp4,image/jpeg,image/png,image/webp";

function isImage(file: File) {
  return ACCEPTED_IMAGE.includes(file.type);
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function resizeImage(dataUrl: string, maxW = 512): Promise<string> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, maxW / img.width);
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", 0.8));
    };
    img.src = dataUrl;
  });
}

function extractFrames(file: File, count = 5): Promise<string[]> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.preload = "auto";
    video.muted = true;
    const url = URL.createObjectURL(file);
    video.src = url;

    video.onloadedmetadata = () => {
      const duration = video.duration;
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d")!;
      const frames: string[] = [];
      let idx = 0;

      const times = Array.from({ length: count }, (_, i) =>
        Math.min(duration * ((i + 1) / (count + 1)), duration - 0.1)
      );

      video.onseeked = () => {
        canvas.width = Math.min(video.videoWidth, 512);
        canvas.height = Math.round((canvas.width / video.videoWidth) * video.videoHeight);
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.7);
        frames.push(dataUrl);
        idx++;
        if (idx < times.length) {
          video.currentTime = times[idx];
        } else {
          URL.revokeObjectURL(url);
          resolve(frames);
        }
      };

      video.currentTime = times[0];
    };

    video.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Failed to load video"));
    };
  });
}

export default function UploadVideo() {
  const { user } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState("");

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;

    if (!ALL_ACCEPTED.includes(selected.type)) {
      setError("Only MP4 videos and JPG/PNG/WebP images are allowed");
      return;
    }
    if (selected.size > 50 * 1024 * 1024) {
      setError("File must be under 50MB");
      return;
    }
    setError("");
    setResult(null);
    setFile(selected);
  };

  const handleUpload = async () => {
    if (!file || !user) return;
    setUploading(true);
    setProgress(10);
    setError("");

    try {
      // Extract frames (video) or convert image to base64
      setProgress(15);
      let frames: string[];
      if (isImage(file)) {
        const raw = await fileToBase64(file);
        const resized = await resizeImage(raw);
        frames = [resized];
      } else {
        frames = await extractFrames(file, 5);
      }
      setProgress(25);

      // Upload to storage
      const bucket = isImage(file) ? "videos" : "videos"; // same bucket for now
      const path = `${user.id}/${Date.now()}_${file.name}`;
      const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(path, file);

      if (uploadError) throw new Error(uploadError.message);
      setProgress(50);

      // Call analysis edge function with frames
      const { data, error: fnError } = await supabase.functions.invoke("analyze-video", {
        body: {
          storage_path: path,
          filename: file.name,
          frames,
          media_type: isImage(file) ? "image" : "video",
        },
      });

      if (fnError) throw new Error(fnError.message);
      setProgress(100);

      setResult(data as AnalysisResult);
    } catch (err: any) {
      setError(err.message || "Analysis failed");
    } finally {
      setUploading(false);
    }
  };

  const reset = () => {
    setFile(null);
    setResult(null);
    setError("");
    setProgress(0);
    if (fileRef.current) fileRef.current.value = "";
  };

  const fileIsImage = file ? isImage(file) : false;

  return (
    <div className="min-h-screen bg-background">
      <AppNav />
      <main className="mx-auto max-w-3xl px-6 py-10">
        <h1 className="font-heading text-3xl font-bold tracking-tight mb-8">
          <span className="text-gradient">Analyze Media</span>
        </h1>

        {!result ? (
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg">Upload Video or Image</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div
                className="flex flex-col items-center justify-center gap-4 rounded-xl border-2 border-dashed border-border bg-muted/30 p-12 cursor-pointer hover:border-primary/50 transition-colors"
                onClick={() => fileRef.current?.click()}
              >
                {file ? (
                  <>
                    {fileIsImage ? (
                      <ImageIcon className="h-12 w-12 text-primary" />
                    ) : (
                      <FileVideo className="h-12 w-12 text-primary" />
                    )}
                    <div className="text-center">
                      <p className="font-medium">{file.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {(file.size / (1024 * 1024)).toFixed(1)} MB · {fileIsImage ? "Image" : "Video"}
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <Upload className="h-12 w-12 text-muted-foreground" />
                    <div className="text-center">
                      <p className="font-medium">Click to select file</p>
                      <p className="text-sm text-muted-foreground">MP4 video or JPG/PNG/WebP image, max 50MB</p>
                    </div>
                  </>
                )}
                <input
                  ref={fileRef}
                  type="file"
                  accept={ACCEPT_STRING}
                  className="hidden"
                  onChange={handleFileChange}
                />
              </div>

              {error && (
                <div className="flex items-center gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  {error}
                </div>
              )}

              {uploading && (
                <div className="space-y-2">
                  <Progress value={progress} />
                  <p className="text-center text-sm text-muted-foreground flex items-center justify-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {progress < 25
                      ? fileIsImage ? "Processing image..." : "Extracting frames..."
                      : progress < 50
                        ? "Uploading..."
                        : "AI analyzing..."}
                  </p>
                </div>
              )}

              <Button
                className="w-full gap-2"
                onClick={handleUpload}
                disabled={!file || uploading}
              >
                {uploading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Analyzing...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4" /> Analyze {fileIsImage ? "Image" : "Media"}
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card className={`shadow-lg border-2 ${result.is_deepfake ? "border-danger/30" : "border-success/30"}`}>
            <CardContent className="py-10">
              <div className="flex flex-col items-center gap-6 text-center">
                {result.is_deepfake ? (
                  <div className="flex h-20 w-20 items-center justify-center rounded-full bg-danger/10">
                    <AlertTriangle className="h-10 w-10 text-danger" />
                  </div>
                ) : (
                  <div className="flex h-20 w-20 items-center justify-center rounded-full bg-success/10">
                    <CheckCircle className="h-10 w-10 text-success" />
                  </div>
                )}

                <div>
                  <h2 className="font-heading text-2xl font-bold">
                    {result.is_deepfake ? "Deepfake Detected" : "Media is Authentic"}
                  </h2>
                  <p className="mt-1 text-muted-foreground">
                    Confidence: {(result.confidence * 100).toFixed(1)}%
                  </p>
                </div>

                <div className="w-full max-w-sm">
                  <div className="relative h-4 rounded-full bg-muted overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-1000 ${
                        result.is_deepfake ? "gradient-danger" : "bg-success"
                      }`}
                      style={{ width: `${result.confidence * 100}%` }}
                    />
                  </div>
                  <div className="mt-2 flex justify-between text-xs text-muted-foreground">
                    <span>Real</span>
                    <span>Fake</span>
                  </div>
                </div>

                {result.details.ai_reasoning && (
                  <div className="w-full rounded-lg bg-muted/50 p-4 text-left">
                    <p className="text-sm font-medium text-muted-foreground mb-1">AI Analysis</p>
                    <p className="text-sm leading-relaxed">{result.details.ai_reasoning}</p>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div className="rounded-lg bg-muted/50 p-3">
                    <p className="text-muted-foreground">Frames</p>
                    <p className="font-heading font-bold">{result.details.frames_analyzed}</p>
                  </div>
                  <div className="rounded-lg bg-muted/50 p-3">
                    <p className="text-muted-foreground">Model</p>
                    <p className="font-heading font-bold text-xs">{result.details.model}</p>
                  </div>
                  <div className="rounded-lg bg-muted/50 p-3">
                    <p className="text-muted-foreground">Time</p>
                    <p className="font-heading font-bold">{result.details.processing_time_ms}ms</p>
                  </div>
                </div>

                <Button variant="outline" onClick={reset} className="mt-4">
                  Analyze Another File
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
