import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import FormScreen from "@/components/auth/FormScreen";
import { Button } from "@/components/ui/button";

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const email = params.get("email") || "";
  const navigate = useNavigate();

  const [code, setCode] = useState("");
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (email) void onSend();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [email]);

  async function onSend() {
    try {
      setSending(true);
      setError(null);
      await fetch("/api/auth/send-code", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
    } catch (e: any) {
      setError(e?.message ?? "Failed to send code");
    } finally {
      setSending(false);
    }
  }

  async function onVerify() {
    try {
      setVerifying(true);
      setError(null);
      const res = await fetch("/api/auth/verify-code", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, code }) });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data?.error || `Error ${res.status}`);
        return;
      }
      navigate("/");
    } catch (e: any) {
      setError(e?.message ?? "Failed to verify");
    } finally {
      setVerifying(false);
    }
  }

  return (
    <FormScreen title="Verify your email" progress={60}
      bottom={<p className="text-xs text-muted-foreground">Didn’t receive the email? Check your spam folder or tap Resend.</p>}
    >
      <div className="grid gap-4">
        <p className="text-sm text-muted-foreground">Enter the 6‑digit code we sent to <span className="font-medium">{email || "your email"}</span>.</p>
        <input
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={6}
          value={code}
          onChange={(e)=> setCode(e.target.value.replace(/\D/g, ""))}
          className="h-12 rounded-md border px-3 text-center text-lg tracking-widest"
          placeholder="••••••"
          aria-label="Verification code"
        />
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <div className="grid gap-2">
          <Button className="h-12 rounded-full" onClick={onVerify} disabled={code.length!==6 || verifying}>{verifying ? "Verifying…" : "Verify"}</Button>
          <Button variant="outline" className="h-12 rounded-full" onClick={onSend} disabled={sending}>{sending ? "Sending…" : "Resend code"}</Button>
        </div>
      </div>
    </FormScreen>
  );
}
