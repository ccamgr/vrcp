import { useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { Button } from "./ui/Button";

type LoginDialogProps = { open: boolean; onClose: () => void };

export default function LoginDialog({ open, onClose }: LoginDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { login, verifyTwoFactor } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [isEmailOtp, setIsEmailOtp] = useState(false);
  const [requiresTwoFactor, setRequiresTwoFactor] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const handleClose = () => {
    setPassword("");
    setCode("");
    setError(null);
    setRequiresTwoFactor(false);
    onClose();
  };

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);
    try {
      const response = await login(username, password);
      if (response.requires2fa) {
        setIsEmailOtp(response.type2fa.some((type) => type.toLowerCase().includes("email")));
        setRequiresTwoFactor(true);
        return;
      }
      dialogRef.current?.close();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Login failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerify = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);
    try {
      await verifyTwoFactor(code, isEmailOtp);
      dialogRef.current?.close();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Two-factor verification failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  const title = requiresTwoFactor ? "Two-factor authentication" : "Sign in to VRChat";

  return (
    <dialog ref={dialogRef} className="vrcp-dialog" aria-labelledby="login-dialog-title" onClose={handleClose}>
      <div className="p-6">
        <h2 id="login-dialog-title" className="text-xl font-bold">{title}</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {requiresTwoFactor
            ? `Enter the ${isEmailOtp ? "email" : "authenticator"} verification code.`
            : "Sign in to view friends in instances and send self-invites."}
        </p>

        {requiresTwoFactor ? (
          <form className="mt-5 space-y-4" onSubmit={handleVerify}>
            <div>
              <label className="mb-1.5 block text-sm font-medium" htmlFor="verification-code">Verification code</label>
              <input autoFocus autoComplete="one-time-code" className="vrcp-input" id="verification-code" onChange={(event) => setCode(event.target.value)} value={code} />
            </div>
            <DialogActions disabled={isSubmitting || !code} isSubmitting={isSubmitting} onClose={() => dialogRef.current?.close()} submitLabel="Verify" />
          </form>
        ) : (
          <form className="mt-5 space-y-4" onSubmit={handleLogin}>
            <div>
              <label className="mb-1.5 block text-sm font-medium" htmlFor="login-username">Username or email</label>
              <input autoFocus autoComplete="username" className="vrcp-input" id="login-username" onChange={(event) => setUsername(event.target.value)} value={username} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium" htmlFor="login-password">Password</label>
              <input autoComplete="current-password" className="vrcp-input" id="login-password" onChange={(event) => setPassword(event.target.value)} type="password" value={password} />
            </div>
            <DialogActions disabled={isSubmitting || !username || !password} isSubmitting={isSubmitting} onClose={() => dialogRef.current?.close()} submitLabel="Sign in" />
          </form>
        )}
        {error && <p className="vrcp-alert--error mt-4" role="alert">{error}</p>}
      </div>
    </dialog>
  );
}

function DialogActions({ disabled, isSubmitting, onClose, submitLabel }: { disabled: boolean; isSubmitting: boolean; onClose: () => void; submitLabel: string }) {
  return (
    <div className="flex justify-end gap-3">
      <Button onClick={onClose} variant="quiet">Cancel</Button>
      <Button disabled={disabled} type="submit" variant="primary">{isSubmitting ? "Please wait..." : submitLabel}</Button>
    </div>
  );
}
