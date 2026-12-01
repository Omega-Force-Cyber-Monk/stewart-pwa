import { useLanguage } from "../../i18n/LanguageProvider";
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  useRegisterRiderMutation,
  useVerifyRegistrationOtpMutation,
  useResendRegistrationOtpMutation,
} from "../../store/api/Auth/auth.api";
import { buildRegisterPayload, mapServerErrors, validateSignupForm, type SignupField, type SignupFieldErrors } from "./signupForm";
import { AuthLayout } from "../../components/layout/AuthLayout";
import { Loader2, Mail, Lock, Eye, EyeOff, AlertTriangle, KeyRound, CheckCircle, Phone, User as UserIcon } from "lucide-react";
import { removeStorageValue, storageKeys } from "../../lib/storage";

type SignupStep = "register" | "verify-otp" | "success";

export default function SignupPage() {
  const { t } = useLanguage();
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const emailParam = searchParams.get("email")?.trim().toLowerCase() || "";
  const requestedStep = searchParams.get("step");
  const [step, setStep] = useState<SignupStep>(
    requestedStep === "verify-otp" && emailParam ? "verify-otp" : "register",
  );

  useEffect(() => {
    if (sessionId) removeStorageValue(storageKeys.abandonedCheckout);
  }, [sessionId]);

  // Registration form state
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState(emailParam);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // OTP Verification state
  const [otp, setOtp] = useState("");
  const [devOtpCode, setDevOtpCode] = useState("");

  const [validationError, setValidationError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<SignupFieldErrors>({});
  const clearFieldError = (field: SignupField) =>
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });

  const navigate = useNavigate();

  const [registerRider, { isLoading: isRegistering, error: registerError }] = useRegisterRiderMutation();
  const [verifyOtp, { isLoading: isVerifying, error: verifyError }] = useVerifyRegistrationOtpMutation();
  const [resendOtp, { isLoading: isResending, error: resendError }] = useResendRegistrationOtpMutation();

  useEffect(() => {
    if (!emailParam) return;
    setEmail(emailParam);
    if (requestedStep === "verify-otp") {
      setStep("verify-otp");
    }
  }, [emailParam, requestedStep]);

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError("");

    setFieldErrors({});

    const values = { fullName, phone, email, password, confirmPassword, sessionId };
    const clientErrors = validateSignupForm(values);
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    try {
      const payload = buildRegisterPayload(values);
      const result = await registerRider(payload).unwrap();
      if (result.success) {
        if (result.delivery?.devOtp) {
          setDevOtpCode(result.delivery.devOtp);
        }
        setStep("verify-otp");
      }
    } catch (err) {
      const data = (err as { data?: { message?: unknown } } | undefined)?.data;
      setFieldErrors(mapServerErrors(data?.message).fieldErrors);
      console.error("Registration failed:", err);
    }
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError("");

    if (!otp.trim()) {
      setValidationError("Please enter the OTP verification code.");
      return;
    }

    try {
      const result = await verifyOtp({ email, otp }).unwrap();
      if (result.success) {
        setStep("success");
      }
    } catch (err) {
      console.error("OTP verification failed:", err);
    }
  };

  const handleResendOtp = async () => {
    setValidationError("");
    if (!email.trim()) {
      setValidationError("Please enter your email address before requesting a new OTP.");
      return;
    }
    try {
      const result = await resendOtp({ email }).unwrap();
      if (result.success) {
        alert("OTP has been resent to your email.");
      }
    } catch (err) {
      console.error("Resending OTP failed:", err);
    }
  };

  // Safe cast for RTK Query error messages
  const getErrorMessage = () => {
    if (validationError) return validationError;

    const activeError = step === "register" ? registerError : (verifyError || resendError);
    if (!activeError) return "";

    if ("data" in activeError) {
      const data = activeError.data as { message?: string | string[] } | undefined;
      const { fieldErrors: serverFieldErrors, general } = mapServerErrors(data?.message);
      if (general.length > 0) return general.join(" ");
      // Field-specific problems are shown next to their inputs.
      if (step === "register" && Object.keys(serverFieldErrors).length > 0) {
        return "Please correct the highlighted fields.";
      }
      return "Failed to complete the action. Please check inputs.";
    }
    return "Something went wrong. Please check your connection.";
  };

  const errorMessage = getErrorMessage();

  return (
    <AuthLayout
      title={t("Start Your Transport Business")}
      subtitle="Register a new profile today, verify your credentials, and get complete access to the launch kit."
    >
      {step === "register" && (
        <>
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-100">
              {t("Create your account")}</h2>
            <p className="mt-2 text-sm text-slate-400">
              {t("Or")}{" "}
              <Link to="/login" className="font-semibold text-cyan-400 hover:text-cyan-300 transition-colors">
                {t("sign in to your existing account")}</Link>
            </p>
          </div>

          {sessionId && (
            <div className="mt-6 bg-[#04B5A3]/10 border border-[#04B5A3]/30 rounded-lg p-4 flex items-start gap-3">
              <CheckCircle className="size-5 text-[#04B5A3] shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="text-[#04B5A3] font-semibold mb-1">{t("Payment Successful!")}</p>
                <p className="text-[#04B5A3]/80 leading-snug">
                  {t("Please create your account below to access your Launch Package.")}</p>
              </div>
            </div>
          )}

          <form className="mt-8 space-y-6" onSubmit={handleRegisterSubmit}>
            {errorMessage && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 flex items-start gap-3">
                <AlertTriangle className="size-5 text-red-400 shrink-0 mt-0.5" />
                <span className="text-sm text-red-200 leading-snug">{errorMessage}</span>
              </div>
            )}

            <div>
              <label htmlFor="fullName" className="block text-sm font-medium text-slate-300">
                {t("Full name")} <span className="text-slate-500 font-normal">({t("optional")})</span></label>
              <div className="mt-2 relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <UserIcon className="size-5 text-slate-400" />
                </div>
                <input
                  id="fullName"
                  aria-invalid={Boolean(fieldErrors.name)}
                  aria-describedby={fieldErrors.name ? "fullName-error" : undefined}
                  name="name"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => { setFullName(e.target.value); clearFieldError("name"); }}
                  placeholder="John Smith"
                  className="block w-full pl-10 pr-3 py-2.5 bg-brand-input border border-brand-border rounded-md text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition"
                />
              </div>
              {fieldErrors.name && (
                <p id="fullName-error" role="alert" className="mt-1.5 text-xs text-red-300">{fieldErrors.name}</p>
              )}
            </div>

            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-slate-300">
                {t("Mobile phone")} <span className="text-slate-500 font-normal">({t("optional")})</span></label>
              <div className="mt-2 relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Phone className="size-5 text-slate-400" />
                </div>
                <input
                  id="phone"
                  aria-invalid={Boolean(fieldErrors.phone)}
                  aria-describedby={fieldErrors.phone ? "phone-error" : undefined}
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => { setPhone(e.target.value); clearFieldError("phone"); }}
                  placeholder="(239) 555-0100"
                  className="block w-full pl-10 pr-3 py-2.5 bg-brand-input border border-brand-border rounded-md text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition"
                />
              </div>
              {fieldErrors.phone && (
                <p id="phone-error" role="alert" className="mt-1.5 text-xs text-red-300">{fieldErrors.phone}</p>
              )}
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-300">
                {t("Email address")}</label>
              <div className="mt-2 relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="size-5 text-slate-400" />
                </div>
                <input
                  id="email"
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? "email-error" : undefined}
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); clearFieldError("email"); }}
                  placeholder="name@example.com"
                  className="block w-full pl-10 pr-3 py-2.5 bg-brand-input border border-brand-border rounded-md text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition"
                />
              </div>
              {fieldErrors.email && (
                <p id="email-error" role="alert" className="mt-1.5 text-xs text-red-300">{fieldErrors.email}</p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-slate-300">
                {t("Password")}</label>
              <div className="mt-2 relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="size-5 text-slate-400" />
                </div>
                <input
                  id="password"
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? "password-error" : undefined}
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); clearFieldError("password"); }}
                  placeholder="••••••••"
                  className="block w-full pl-10 pr-10 py-2.5 bg-brand-input border border-brand-border rounded-md text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={t(showPassword ? "Hide password" : "Show password")}
                  className="cursor-pointer absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-white transition-colors"
                >
                  {showPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                </button>
              </div>
              {fieldErrors.password && (
                <p id="password-error" role="alert" className="mt-1.5 text-xs text-red-300">{fieldErrors.password}</p>
              )}
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-slate-300">
                {t("Confirm Password")}</label>
              <div className="mt-2 relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="size-5 text-slate-400" />
                </div>
                <input
                  id="confirmPassword"
                  aria-invalid={Boolean(fieldErrors.confirmPassword)}
                  aria-describedby={fieldErrors.confirmPassword ? "confirmPassword-error" : undefined}
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={(e) => { setConfirmPassword(e.target.value); clearFieldError("confirmPassword"); }}
                  placeholder="••••••••"
                  className="block w-full pl-10 pr-10 py-2.5 bg-brand-input border border-brand-border rounded-md text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={t(showConfirmPassword ? "Hide password" : "Show password")}
                  className="cursor-pointer absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-white transition-colors"
                >
                  {showConfirmPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                </button>
              </div>
              {fieldErrors.confirmPassword && (
                <p id="confirmPassword-error" role="alert" className="mt-1.5 text-xs text-red-300">{fieldErrors.confirmPassword}</p>
              )}
            </div>

            <div>
              <button
                type="submit"
                disabled={isRegistering}
                className="w-full flex justify-center items-center gap-2 h-10 px-4 border border-transparent rounded-md text-sm font-semibold text-white bg-brand-btn hover:bg-brand-btn-hover focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-brand-page focus:ring-cyan-500 transition disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isRegistering && <Loader2 className="size-4 animate-spin" />}
                {t("Sign up")}</button>
            </div>
          </form>
        </>
      )}

      {step === "verify-otp" && (
        <>
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-100">
              {t("Verify your email")}</h2>
            <p className="mt-2 text-sm text-slate-400">
              {t("We sent a verification code to")}<span className="font-medium text-slate-200">{email}</span>
            </p>
          </div>

          <form className="mt-8 space-y-6" onSubmit={handleOtpSubmit}>
            {errorMessage && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 flex items-start gap-3">
                <AlertTriangle className="size-5 text-red-400 shrink-0 mt-0.5" />
                <span className="text-sm text-red-200 leading-snug">{errorMessage}</span>
              </div>
            )}

            {devOtpCode && (
              <div className="bg-cyan-500/10 border border-cyan-500/30 rounded-lg p-4 text-center">
                <p className="text-sm text-cyan-200 font-medium">
                  {t("Development OTP:")}<span className="text-cyan-400 font-bold text-lg select-all">{devOtpCode}</span>
                </p>
              </div>
            )}

            <div>
              <label htmlFor="otp" className="block text-sm font-medium text-slate-300">
                {t("Verification Code")}</label>
              <div className="mt-2 relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <KeyRound className="size-5 text-slate-400" />
                </div>
                <input
                  id="otp"
                  name="otp"
                  type="text"
                  required
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder={t("Enter OTP")}
                  className="block w-full pl-10 pr-3 py-2.5 bg-brand-input border border-brand-border rounded-md text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 tracking-wider text-center transition"
                />
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <button
                type="submit"
                disabled={isVerifying}
                className="w-full flex justify-center items-center gap-2 h-10 px-4 border border-transparent rounded-md text-sm font-semibold text-white bg-brand-btn hover:bg-brand-btn-hover focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-brand-page focus:ring-cyan-500 transition disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isVerifying && <Loader2 className="size-4 animate-spin" />}
                {t("Confirm Verification")}</button>

              <button
                type="button"
                onClick={handleResendOtp}
                disabled={isResending}
                className="w-full text-center text-sm font-semibold text-cyan-400 hover:text-cyan-300 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {t(isResending ? "Resending..." : "Resend OTP Code")}
              </button>
            </div>
          </form>
        </>
      )}

      {step === "success" && (
        <div className="text-center py-6">
          <CheckCircle className="size-16 text-cyan-400 mx-auto animate-pulse" />
          <p className="mt-4 text-slate-200 text-sm font-semibold leading-relaxed">
            {t("Your account has been verified successfully. You can now log in and configure your transport setup.")}</p>
          <div className="mt-8">
            <button
              onClick={() => navigate("/login")}
              className="w-full flex justify-center items-center h-10 px-4 border border-transparent rounded-md text-sm font-semibold text-white bg-brand-btn hover:bg-brand-btn-hover transition"
            >
              {t("Proceed to Login")}</button>
          </div>
        </div>
      )}
    </AuthLayout>
  );
}
