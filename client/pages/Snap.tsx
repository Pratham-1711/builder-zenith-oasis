import MobileShell from "@/components/layout/MobileShell";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useRef, useState, useEffect, useMemo } from "react";
import { Camera, Image as ImageIcon, Mic, Square, Loader2, Wand2, Trash2, Check } from "lucide-react";
import { snapsStore } from "@/data/snaps";
import { useNavigate } from "react-router-dom";
import { useLocationState } from "@/context/location";
import type { AiDescribeRequest, AiDescribeResponse } from "@shared/api";
import { toast } from "@/hooks/use-toast";

export default function Snap() {
  const fileInputCam = useRef<HTMLInputElement>(null);
  const fileInputGallery = useRef<HTMLInputElement>(null);

  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>();
  const [audioDataUrl, setAudioDataUrl] = useState<string | undefined>();
  const [recording, setRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const [recordMs, setRecordMs] = useState(0);
  const timerRef = useRef<number | null>(null);
  const [description, setDescription] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);

  const navigate = useNavigate();
  const loc = useLocationState();

  useEffect(() => {
    if (!loc.live && !loc.cityLine) loc.startLive();
  }, [loc]);

  // Auto-AI when media changes and user hasn't typed yet
  useEffect(() => {
    if ((imageDataUrl || audioDataUrl) && !dirty) {
      void runAI("Auto-filled from media");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imageDataUrl, audioDataUrl]);

  const hasMedia = !!imageDataUrl || !!audioDataUrl;

  function onPickCamera() {
    fileInputCam.current?.click();
  }
  function onPickGallery() {
    fileInputGallery.current?.click();
  }

  function readFileAsDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  async function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const dataUrl = await readFileAsDataUrl(f);
    setImageDataUrl(dataUrl);
  }

  function clearImage() {
    setImageDataUrl(undefined);
  }

  async function startRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : MediaRecorder.isTypeSupported("audio/mp4")
        ? "audio/mp4"
        : undefined;
      const mr = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      const chunks: BlobPart[] = [];
      mr.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };
      mr.onstop = async () => {
        const blob = new Blob(chunks, { type: mime ?? "audio/webm" });
        const dataUrl = await readFileAsDataUrl(new File([blob], "voice-note"));
        setAudioDataUrl(dataUrl);
        if (timerRef.current) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        setRecording(false);
      };
      mr.start();
      mediaRecorderRef.current = mr;
      setRecording(true);
      setRecordMs(0);
      timerRef.current = window.setInterval(() => setRecordMs((ms) => ms + 100), 100) as unknown as number;
    } catch (err) {
      toast({ title: "Microphone blocked", description: "Please allow mic access to record a voice note." });
    }
  }

  function stopRecording() {
    mediaRecorderRef.current?.stop();
    mediaRecorderRef.current?.stream.getTracks().forEach((t) => t.stop());
  }

  function clearAudio() {
    setAudioDataUrl(undefined);
  }

  async function runAI(hint?: string) {
    try {
      if (!hasMedia) return;
      setAiLoading(true);
      setAiError(null);
      const payload: AiDescribeRequest = { imageDataUrl, audioDataUrl, hint };
      const res = await fetch("/api/ai/describe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        const msg = data?.error || `AI error (${res.status})`;
        setAiError(msg);
        toast({ title: "AI unavailable", description: msg });
        setAiLoading(false);
        return;
      }
      const data = (await res.json()) as AiDescribeResponse;
      setDescription(data.description);
      setDirty(false);
      setAiLoading(false);
    } catch (err: any) {
      setAiError(String(err?.message ?? err));
      setAiLoading(false);
    }
  }

  function onSubmit() {
    const title = description ? `${description.substring(0, 40)}${description.length > 40 ? "…" : ""}` : "New Snap";
    snapsStore.add({
      id: crypto.randomUUID(),
      title,
      category: "General",
      description,
      createdAt: Date.now(),
      status: "submitted",
      location: loc.cityLine || "Near you",
      image: imageDataUrl,
    });
    toast({ title: "Snap saved", description: "View it in My Snaps" });
    navigate("/snaps");
  }

  const timeStr = useMemo(() => {
    const s = Math.floor(recordMs / 1000);
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m}:${rem.toString().padStart(2, "0")}`;
  }, [recordMs]);

  return (
    <MobileShell>
      <div className="space-y-4">
        <h1 className="mb-1 text-2xl font-bold">Snap</h1>
        <p className="text-sm text-muted-foreground">Add a photo, a voice note, and a short description.</p>

        {/* Media preview */}
        {imageDataUrl ? (
          <div className="overflow-hidden rounded-xl border bg-card">
            <img src={imageDataUrl} alt="Selected" className="w-full aspect-[4/3] object-cover" />
            <div className="flex items-center justify-between p-2">
              <span className="text-xs text-muted-foreground">Photo selected</span>
              <Button size="sm" variant="ghost" onClick={clearImage}><Trash2 className="mr-1"/>Remove</Button>
            </div>
          </div>
        ) : null}

        {audioDataUrl ? (
          <div className="rounded-xl border bg-card p-3">
            <div className="mb-2 text-sm font-medium">Voice note</div>
            <audio src={audioDataUrl} controls className="w-full" />
            <div className="mt-2 flex justify-end">
              <Button size="sm" variant="ghost" onClick={clearAudio}><Trash2 className="mr-1"/>Remove</Button>
            </div>
          </div>
        ) : null}

        {/* Controls */}
        <div className="grid grid-cols-3 gap-3">
          <Button variant="secondary" onClick={onPickCamera} className="h-14 flex-col">
            <Camera className="mb-1" />
            <span className="text-xs">Camera</span>
          </Button>
          <Button variant="secondary" onClick={onPickGallery} className="h-14 flex-col">
            <ImageIcon className="mb-1" />
            <span className="text-xs">Gallery</span>
          </Button>
          {!recording ? (
            <Button variant="secondary" onClick={startRecording} className="h-14 flex-col">
              <Mic className="mb-1" />
              <span className="text-xs">Voice</span>
            </Button>
          ) : (
            <Button variant="destructive" onClick={stopRecording} className="h-14 flex-col">
              <Square className="mb-1" />
              <span className="text-xs">Stop {timeStr}</span>
            </Button>
          )}
        </div>
        <input ref={fileInputCam} onChange={onFileChange} type="file" accept="image/*" capture="environment" className="hidden" />
        <input ref={fileInputGallery} onChange={onFileChange} type="file" accept="image/*" className="hidden" />

        {/* Description with AI */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium">Description</label>
            <Button variant="ghost" size="sm" disabled={!hasMedia || aiLoading} onClick={() => runAI("Summarize the issue")}>
              {aiLoading ? <Loader2 className="mr-2 animate-spin" /> : <Wand2 className="mr-2" />} Auto-fill
            </Button>
          </div>
          <Textarea
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              setDirty(true);
            }}
            placeholder="Describe the problem..."
            rows={5}
          />
          {aiError ? <p className="text-xs text-destructive">{aiError}</p> : null}
          <div className="flex justify-end">
            <Button onClick={onSubmit} disabled={!description.trim()}>
              <Check className="mr-2" /> Save to My Snaps
            </Button>
          </div>
        </div>
      </div>
    </MobileShell>
  );
}
