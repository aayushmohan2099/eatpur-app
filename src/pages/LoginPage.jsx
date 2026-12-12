import React, { useEffect, useRef, useState } from "react";
import {
  getCaptcha,
  loginUser,
  registerUser,
  requestOtp,
  resetForgotPassword,
  socialAuth,
  verifyOtp,
} from "../api/authApi";
import { useNavigate, useLocation } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import { useCart } from "../context/CartContext";
import { notifyAuthChange } from "../utils/useUserRole";
import PageMeta from "../components/PageMeta";

const SIGNUP_OTP_PURPOSE = "EPN_OTP_SIGNUP";
const FORGOT_OTP_PURPOSE = "EPN_OTP_PWD_RESET";
const OTP_RESEND_DELAY_SECONDS = 120;

export default function AuthPage() {
  const [captcha, setCaptcha] = useState(null);
  const location = useLocation();
  const [isLogin, setIsLogin] = useState(location.pathname !== "/signup");
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [successMessage, setSuccessMessage] = useState("");
  const [isEmailLocked, setIsEmailLocked] = useState(false);

  // 4-Digit OTP states (shared between Signup & Forgot Password)
  const [otpSent, setOtpSent] = useState(false);
  const [otpDigits, setOtpDigits] = useState(["", "", "", ""]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const otpInputRefs = useRef([]);

  // Password visibility states
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [form, setForm] = useState({
    username: "",
    email: "",
    mobile: "",
    age: "",
    password: "",
    password_confirm: "",
    captcha_answer: "",
  });

  const [forgotForm, setForgotForm] = useState({
    mobile: "",
    new_password: "",
    confirm_password: "",
  });

  const navigate = useNavigate();
  const { dispatch } = useCart();

  const otpCode = otpDigits.join("");

  const finishAuthentication = () => {
    if (location.state?.openCart) {
      dispatch({ type: "OPEN_CART" });
    }
    navigate(location.state?.returnTo || "/");
  };

  const fetchCaptcha = async () => {
    const data = await getCaptcha();
    setCaptcha(data);
  };

  useEffect(() => {
    fetchCaptcha();
  }, []);

  // Resend OTP countdown timer
  useEffect(() => {
    if (resendTimer <= 0) return;
    const timer = setInterval(() => {
      setResendTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendTimer]);

  // Auto-focus first OTP box when OTP is sent
  useEffect(() => {
    if (otpSent) {
      setTimeout(() => {
        otpInputRefs.current[0]?.focus();
      }, 100);
    }
  }, [otpSent]);

  const extractBackendErrors = (err, fallbackMessage) => {
    const rawBase64 = err?.response?.data?.data || err?.data;

    if (typeof rawBase64 === "string") {
      try {
        const standard = rawBase64.replace(/-/g, "+").replace(/_/g, "/");
        const padded = standard.padEnd(
          standard.length + ((4 - (standard.length % 4)) % 4),
          "=",
        );
        const decodedStr = new TextDecoder().decode(
          Uint8Array.from(atob(padded), (m) => m.codePointAt(0)),
        );

        if (decodedStr.startsWith("HEALTHY_LIFE")) {
          const parsed = JSON.parse(decodedStr.slice(12));
          return parsed.errors || parsed;
        }
        return { detail: "Invalid secure response prefix." };
      } catch (e) {
        return { detail: "Failed to parse secure server response." };
      }
    }

    if (err?.response?.data?.errors || err?.errors) {
      return err?.response?.data?.errors || err?.errors;
    }
    if (err?.response?.data?.detail || err?.data?.detail || err?.detail) {
      return {
        detail:
          err?.response?.data?.detail || err?.data?.detail || err?.detail,
      };
    }
    if (typeof err?.message === "string" && err.message) {
      return { detail: err.message };
    }
    return { detail: fallbackMessage };
  };

  const resetOtpState = () => {
    setOtpSent(false);
    setOtpDigits(["", "", "", ""]);
    setResendTimer(0);
  };

  // Handle typing or mobile SMS autofill inside the 4 boxes
  const handleOtpChange = (index, rawValue) => {
    const clean = rawValue.replace(/\D/g, "");

    if (!clean) {
      const updated = [...otpDigits];
      updated[index] = "";
      setOtpDigits(updated);
      return;
    }

    // Handle full 4-digit autofill (e.g., iOS/Android SMS suggestion)
    if (clean.length > 1) {
      const chars = clean.slice(0, 4).split("");
      const updated = ["", "", "", ""];
      chars.forEach((char, i) => {
        updated[i] = char;
      });
      setOtpDigits(updated);
      const nextFocusIndex = Math.min(chars.length, 3);
      otpInputRefs.current[nextFocusIndex]?.focus();
      return;
    }

    const updated = [...otpDigits];
    updated[index] = clean;
    setOtpDigits(updated);

    if (index < 3) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  // Handle Backspace & Left/Right arrow navigation across boxes
  const handleOtpKeyDown = (index, e) => {
    if (e.key === "Backspace") {
      if (otpDigits[index]) {
        const updated = [...otpDigits];
        updated[index] = "";
        setOtpDigits(updated);
      } else if (index > 0) {
        const updated = [...otpDigits];
        updated[index - 1] = "";
        setOtpDigits(updated);
        otpInputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 3) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  // Handle pasting 4-digit code into any box
  const handleOtpPaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 4);

    if (!pasted) return;

    const updated = ["", "", "", ""];
    pasted.split("").forEach((char, i) => {
      updated[i] = char;
    });
    setOtpDigits(updated);
    const focusIdx = Math.min(pasted.length, 3);
    otpInputRefs.current[focusIdx]?.focus();
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      const res = await socialAuth({
        provider: "google",
        token: credentialResponse.credential,
      });

      if (res && res.access) {
        localStorage.setItem("access", res.access);
        localStorage.setItem("refresh", res.refresh);
        localStorage.setItem("role", res.user?.role_name || "CUSTOMER");
        if (res.user?.id) {
          localStorage.setItem("user_id", String(res.user.id));
        }
        notifyAuthChange();
        window.dispatchEvent(new Event("eatpur-auth-change"));
        setErrors({});
        setSuccessMessage("Google Login successful! Redirecting...");
        setTimeout(() => {
          finishAuthentication();
        }, 1500);
      } else if (res && res.action === "requires_registration") {
        setIsForgotPassword(false);
        setIsLogin(false);
        resetOtpState();
        setForm((prev) => ({ ...prev, email: res.email }));
        setIsEmailLocked(true);
        setErrors({});
        setSuccessMessage(
          "Google email verified! Please complete your details to register.",
        );
      }
    } catch (err) {
      console.error(err);
      setErrors({ detail: "Google authentication failed or server error." });
    }
  };

  // Send OTP for Signup
  const handleSendOtp = async () => {
    if (!validateForm()) return;

    setIsSubmitting(true);
    setErrors({});
    setSuccessMessage("");

    try {
      const res = await requestOtp({
        mobile_number: form.mobile,
        purpose: SIGNUP_OTP_PURPOSE,
      });

      if (
        res &&
        (res.errors ||
          res.error ||
          (res.detail && res.detail !== "OTP sent." && !res.expires_at))
      ) {
        setErrors(res.errors || res.error || { detail: res.detail });
        return;
      }

      setOtpSent(true);
      setOtpDigits(["", "", "", ""]);
      setResendTimer(OTP_RESEND_DELAY_SECONDS);
      setSuccessMessage(`4-digit OTP sent to +91 ${form.mobile}`);
    } catch (err) {
      setErrors(
        extractBackendErrors(err, "Failed to send OTP. Please try again."),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Send OTP for Forgot Password
  const handleSendForgotOtp = async () => {
    if (!/^\d{10}$/.test(forgotForm.mobile)) {
      setErrors({ mobile: "Mobile must be exactly 10 digits" });
      return;
    }

    setIsSubmitting(true);
    setErrors({});
    setSuccessMessage("");

    try {
      const res = await requestOtp({
        mobile_number: forgotForm.mobile,
        purpose: FORGOT_OTP_PURPOSE,
      });

      if (
        res &&
        (res.errors ||
          res.error ||
          (res.detail && res.detail !== "OTP sent." && !res.expires_at))
      ) {
        setErrors(res.errors || res.error || { detail: res.detail });
        return;
      }

      setOtpSent(true);
      setOtpDigits(["", "", "", ""]);
      setResendTimer(OTP_RESEND_DELAY_SECONDS);
      setSuccessMessage(`4-digit OTP sent to +91 ${forgotForm.mobile}`);
    } catch (err) {
      setErrors(
        extractBackendErrors(err, "Failed to send OTP. Please try again."),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit Forgot Password (Step 1: Send OTP, Step 2: Verify OTP & Reset Password)
  const handleForgotPasswordSubmit = async (e) => {
    e.preventDefault();

    const newErrors = {};
    if (!/^\d{10}$/.test(forgotForm.mobile)) {
      newErrors.mobile = "Mobile must be exactly 10 digits";
    }
    if (!forgotForm.new_password) {
      newErrors.new_password = "New password is required";
    } else if (forgotForm.new_password.length < 4) {
      newErrors.new_password = "Password must be at least 4 characters";
    }
    if (!forgotForm.confirm_password) {
      newErrors.confirm_password = "Please confirm your new password";
    } else if (forgotForm.new_password !== forgotForm.confirm_password) {
      newErrors.confirm_password = "Passwords do not match";
    }
    if (otpSent && !/^\d{4}$/.test(otpCode)) {
      newErrors.otp_code =
        "Please enter all 4 digits of the OTP sent to your mobile.";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    if (!otpSent) {
      await handleSendForgotOtp();
      return;
    }

    setIsSubmitting(true);
    setErrors({});
    setSuccessMessage("");

    try {
      const res = await resetForgotPassword({
        mobile_number: forgotForm.mobile,
        purpose: FORGOT_OTP_PURPOSE,
        otp_code: otpCode,
        new_password: forgotForm.new_password,
      });

      if (
        res &&
        (res.errors ||
          res.error ||
          (res.detail &&
            !res.detail.toLowerCase().includes("reset successfully")))
      ) {
        setErrors(res.errors || res.error || { detail: res.detail });
        return;
      }

      const resetMobile = forgotForm.mobile;
      resetOtpState();
      setForgotForm({
        mobile: "",
        new_password: "",
        confirm_password: "",
      });
      setForm((prev) => ({
        ...prev,
        username: resetMobile,
        password: "",
      }));
      setIsForgotPassword(false);
      setIsLogin(true);
      setErrors({});
      setSuccessMessage("Password reset successfully! Please sign in.");
    } catch (err) {
      setErrors(
        extractBackendErrors(
          err,
          "Failed to reset password. Please check your OTP and try again.",
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    // Step 1 on Signup: Send 4-digit OTP first
    if (!isLogin && !otpSent) {
      await handleSendOtp();
      return;
    }

    // Step 2 on Signup: Validate 4-digit OTP before calling verify API
    if (!isLogin && otpSent) {
      if (!/^\d{4}$/.test(otpCode)) {
        setErrors({
          otp_code: "Please enter all 4 digits of the OTP sent to your mobile.",
        });
        return;
      }
    }

    const loginIdentifier = form.username.trim();
    const isEmailIdentifier = loginIdentifier.includes("@");
    const isMobileIdentifier = /^\d{10,15}$/.test(loginIdentifier);
    const payload = {
      ...form,
      username: isLogin ? loginIdentifier : form.mobile,
      email: isLogin ? (isEmailIdentifier ? loginIdentifier : "") : form.email,
      mobile: isLogin ? (isMobileIdentifier ? loginIdentifier : "") : form.mobile,
      captcha_id: captcha?.captcha_id,
    };

    setIsSubmitting(true);
    setErrors({});

    try {
      // Verify 4-digit OTP before creating account on Signup
      if (!isLogin) {
        const verifyRes = await verifyOtp({
          mobile_number: form.mobile,
          purpose: SIGNUP_OTP_PURPOSE,
          otp_code: otpCode,
        });

        if (
          verifyRes &&
          (verifyRes.errors ||
            verifyRes.error ||
            (verifyRes.detail && verifyRes.detail !== "OTP verified."))
        ) {
          setErrors(
            verifyRes.errors ||
              verifyRes.error || { detail: verifyRes.detail },
          );
          setSuccessMessage("");
          return;
        }
      }

      const res = isLogin
        ? await loginUser(payload)
        : await registerUser(payload);

      if (res && (res.errors || res.error || (res.detail && !res.access))) {
        setErrors(res.errors || res.error || { detail: res.detail });
        setSuccessMessage("");
        fetchCaptcha();
        return;
      }

      if (res && res.access) {
        localStorage.setItem("access", res.access);
        localStorage.setItem("refresh", res.refresh);
        const userRole = res.user?.role_name || "CUSTOMER";
        localStorage.setItem("role", userRole);
        if (res.user?.id) {
          localStorage.setItem("user_id", String(res.user.id));
        }

        notifyAuthChange();
        window.dispatchEvent(new Event("eatpur-auth-change"));

        setErrors({});
        setSuccessMessage(
          isLogin
            ? "Login successful! Redirecting..."
            : "Account created successfully! Redirecting...",
        );

        setTimeout(() => {
          finishAuthentication();
        }, 1500);
      }
    } catch (err) {
      setSuccessMessage("");
      setErrors(
        extractBackendErrors(
          err,
          "Authentication failed. Please check your details.",
        ),
      );
      fetchCaptcha();
    } finally {
      setIsSubmitting(false);
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!form.password) newErrors.password = "Password is required";

    if (isLogin) {
      if (!form.username.trim()) {
        newErrors.username = "Mobile number, username, or email is required";
      }
    } else if (!form.mobile) {
      newErrors.mobile = "Mobile number is required";
    } else if (!/^\d{10}$/.test(form.mobile)) {
      newErrors.mobile = "Mobile must be exactly 10 digits";
    }

    if (!isLogin) {
      if (
        form.password &&
        form.password_confirm &&
        form.password !== form.password_confirm
      ) {
        newErrors.password_confirm = "Passwords do not match";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const isAlreadyRegisteredError = String(errors.detail || "")
    .toLowerCase()
    .includes("already registered");

  const renderEyeIcon = (isVisible) =>
    isVisible ? (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        strokeWidth="1.5"
        stroke="currentColor"
        className="w-5 h-5"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z"
        />
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
        />
      </svg>
    ) : (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        strokeWidth="1.5"
        stroke="currentColor"
        className="w-5 h-5"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88"
        />
      </svg>
    );

  return (
    <div className="min-h-screen flex items-center justify-center bg-eatpur-white-warm text-eatpur-dark px-4 pt-24 pb-12 relative z-10 transition-colors">
      <PageMeta
        title={
          isForgotPassword
            ? "Reset Password | EatPur Naturals"
            : isLogin
              ? "Log In to EatPur Naturals"
              : "Create Your EatPur Naturals Account"
        }
        description={
          isLogin
            ? "Log in to your EatPur Naturals account to manage orders, addresses and your shopping experience."
            : "Create an EatPur Naturals account to shop wholesome millet foods and manage your orders."
        }
        noIndex
      />
      <div className="w-full min-w-0 max-w-5xl vintage-card bg-white rounded-2xl overflow-hidden shadow-sm border border-black/5 grid md:grid-cols-2">
        {/* LEFT PANEL */}
        <div className="hidden md:flex flex-col justify-center p-12 bg-eatpur-green-dark relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,rgba(255,255,255,0.05)_0%,transparent_70%)] pointer-events-none" />
          {isForgotPassword ? (
            <div className="relative z-10">
              <h1 className="text-3xl font-display text-white mb-6 tracking-wide drop-shadow-sm">
                Reset Your Password 🔑
              </h1>
              <ul className="text-white/80 space-y-3 font-serif text-[15px]">
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-white opacity-70"></span>{" "}
                  Step 1: Enter your registered 10-digit mobile number
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-white opacity-70"></span>{" "}
                  Step 2: Enter the 4-digit SMS OTP & choose a new password
                </li>
              </ul>
            </div>
          ) : isLogin ? (
            <div className="relative z-10">
              <h1 className="text-4xl font-display text-white mb-6 tracking-wide drop-shadow-sm">
                Welcome Back 👋
              </h1>
              <p className="text-white/80 font-serif italic text-lg leading-relaxed">
                Login to continue your EatPur journey. Fresh meals. Clean
                lifestyle. Premium experience.
              </p>
            </div>
          ) : (
            <div className="relative z-10">
              <h1 className="text-3xl font-display text-white mb-6 tracking-wide drop-shadow-sm">
                Create Your Account 🚀
              </h1>
              <ul className="text-white/80 space-y-3 font-serif text-[15px]">
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-white opacity-70"></span>{" "}
                  Step 1: Enter your 10-digit mobile number & password
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-white opacity-70"></span>{" "}
                  Step 2: Verify with the 4-digit SMS OTP
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-white opacity-70 mt-2"></span>
                  <div>
                    Password must include:
                    <ul className="ml-4 mt-1 space-y-1 text-white/70 italic text-sm">
                      <li>- 4+ characters</li>
                    </ul>
                  </div>
                </li>
              </ul>
            </div>
          )}
        </div>

        {/* RIGHT PANEL */}
        <div className="min-w-0 p-4 sm:p-6 md:p-12 bg-white flex flex-col justify-center">
          {/* Top Mode Tabs (Sign In / Sign Up) */}
          {!isForgotPassword && (
            <div className="flex mb-8 bg-eatpur-white-warm p-1 rounded-xl overflow-hidden border border-black/5 shadow-inner">
              <button
                type="button"
                onClick={() => {
                  setIsForgotPassword(false);
                  setIsLogin(true);
                  setIsEmailLocked(false);
                  resetOtpState();
                  setErrors({});
                  setSuccessMessage("");
                  navigate("/login");
                }}
                className={`w-1/2 py-2.5 text-sm font-medium rounded-lg transition-all ${
                  isLogin
                    ? "bg-white text-eatpur-green-dark shadow-sm border border-black/5"
                    : "text-eatpur-text-light hover:text-eatpur-dark"
                }`}
              >
                Already? Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsForgotPassword(false);
                  setIsLogin(false);
                  setIsEmailLocked(false);
                  resetOtpState();
                  setErrors({});
                  setSuccessMessage("");
                  navigate("/signup");
                }}
                className={`w-1/2 py-2.5 text-sm font-medium rounded-lg transition-all ${
                  !isLogin
                    ? "bg-white text-eatpur-green-dark shadow-sm border border-black/5"
                    : "text-eatpur-text-light hover:text-eatpur-dark"
                }`}
              >
                First Time? Sign Up
              </button>
            </div>
          )}

          {isForgotPassword && (
            <div className="mb-4">
              <button
                type="button"
                onClick={() => {
                  setIsForgotPassword(false);
                  setIsLogin(true);
                  resetOtpState();
                  setErrors({});
                  setSuccessMessage("");
                }}
                className="text-xs font-semibold text-eatpur-green-dark hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                ← Back to Sign In
              </button>
            </div>
          )}

          <h2 className="text-3xl font-display text-eatpur-dark mb-6 text-center tracking-tight">
            {isForgotPassword
              ? "Reset Password"
              : isLogin
                ? "Welcome Back"
                : "Create Account"}
          </h2>

          {!isForgotPassword && (
            <>
              <div className="flex justify-center mb-6">
                <GoogleLogin
                  onSuccess={handleGoogleSuccess}
                  onError={() => setErrors({ detail: "Google Login Failed" })}
                  theme="outline"
                  size="large"
                  shape="rectangular"
                  text={isLogin ? "signin_with" : "signup_with"}
                />
              </div>

              <div className="flex items-center gap-3 mb-6">
                <hr className="w-full border-black/10" />
                <span className="text-xs text-eatpur-text-light font-medium uppercase tracking-wider">
                  OR
                </span>
                <hr className="w-full border-black/10" />
              </div>
            </>
          )}

          {successMessage && (
            <div className="mb-6 p-3.5 rounded-xl border border-green-200 bg-green-50 text-green-700 text-sm font-medium flex items-center justify-center gap-2 shadow-sm">
              <span>✅</span> {successMessage}
            </div>
          )}

          {Object.keys(errors).length > 0 && (
            <div className="mb-6 p-4 rounded-xl border border-red-200 bg-red-50 text-red-700 text-sm font-medium flex items-start gap-3 shadow-sm">
              <span className="text-lg leading-none mt-0.5">⚠️</span>
              <div className="w-full min-w-0">
                <ul className="flex min-w-0 flex-col gap-1.5 list-disc list-inside w-full">
                  {Object.entries(errors).map(([field, msg]) => {
                    const displayField =
                      field === "detail" || field === "non_field_errors"
                        ? "Error"
                        : field.replace(/_/g, " ");

                    let displayMsg = msg;
                    if (Array.isArray(msg)) {
                      displayMsg = msg.join(" | ");
                    } else if (typeof msg === "object" && msg !== null) {
                      displayMsg = JSON.stringify(msg);
                    }

                    return (
                      <li key={field} className="min-w-0 break-words">
                        <span className="capitalize font-bold mr-1">
                          {displayField}:
                        </span>
                        {displayMsg}
                      </li>
                    );
                  })}
                </ul>

                {isAlreadyRegisteredError && (
                  <button
                    type="button"
                    onClick={() => {
                      setForm((prev) => ({ ...prev, username: prev.mobile }));
                      setIsLogin(true);
                      resetOtpState();
                      setErrors({});
                      setSuccessMessage("");
                      navigate("/login");
                    }}
                    className="mt-2.5 inline-flex items-center gap-1 text-xs font-bold text-eatpur-green-dark underline hover:opacity-80"
                  >
                    Switch to Sign In with {form.mobile} →
                  </button>
                )}
              </div>
            </div>
          )}

          {/* FORGOT PASSWORD FORM */}
          {isForgotPassword ? (
            <form
              onSubmit={handleForgotPasswordSubmit}
              className="space-y-5 font-sans"
            >
              <div>
                <div className="relative w-full">
                  <input
                    type="text"
                    placeholder="Enter Registered 10-Digit Mobile Number"
                    value={forgotForm.mobile}
                    maxLength={10}
                    inputMode="numeric"
                    autoComplete="tel"
                    readOnly={otpSent}
                    aria-label="Registered Mobile Number"
                    className={`w-full p-3.5 rounded-xl border outline-none text-eatpur-dark placeholder:text-eatpur-text-light shadow-inner font-serif transition-colors ${
                      otpSent
                        ? "bg-green-50/60 border-eatpur-green-dark/40 pr-24 cursor-not-allowed"
                        : "bg-eatpur-white-warm border-black/10 focus:border-eatpur-green-dark"
                    }`}
                    onChange={(e) =>
                      setForgotForm((prev) => ({
                        ...prev,
                        mobile: e.target.value.replace(/\D/g, ""),
                      }))
                    }
                  />
                  {otpSent && (
                    <button
                      type="button"
                      onClick={() => {
                        resetOtpState();
                        setSuccessMessage("");
                        setErrors({});
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-eatpur-green-dark hover:underline bg-white px-2.5 py-1 rounded-md border border-eatpur-green-dark/20"
                    >
                      Change
                    </button>
                  )}
                </div>
                {errors.mobile && (
                  <p className="text-red-500 text-xs mt-1.5 ml-1 font-medium">
                    {Array.isArray(errors.mobile)
                      ? errors.mobile[0]
                      : errors.mobile}
                  </p>
                )}
              </div>

              {/* New Password */}
              <div>
                <div className="relative w-full">
                  <input
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={forgotForm.new_password}
                    placeholder="Enter New Password "
                    className="w-full p-3.5 pr-12 rounded-xl bg-eatpur-white-warm border border-black/10 focus:border-eatpur-green-dark outline-none text-eatpur-dark placeholder:text-eatpur-text-light shadow-inner font-serif transition-colors"
                    onChange={(e) =>
                      setForgotForm((prev) => ({
                        ...prev,
                        new_password: e.target.value,
                      }))
                    }
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-eatpur-dark focus:outline-none flex items-center justify-center"
                  >
                    {renderEyeIcon(showPassword)}
                  </button>
                </div>
                {errors.new_password && (
                  <p className="text-red-500 text-xs mt-1.5 ml-1 font-medium">
                    {Array.isArray(errors.new_password)
                      ? errors.new_password[0]
                      : errors.new_password}
                  </p>
                )}
              </div>

              {/* Confirm New Password */}
              <div>
                <div className="relative w-full">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={forgotForm.confirm_password}
                    placeholder="Confirm New Password"
                    className="w-full p-3.5 pr-12 rounded-xl bg-eatpur-white-warm border border-black/10 focus:border-eatpur-green-dark outline-none text-eatpur-dark placeholder:text-eatpur-text-light shadow-inner font-serif transition-colors"
                    onChange={(e) =>
                      setForgotForm((prev) => ({
                        ...prev,
                        confirm_password: e.target.value,
                      }))
                    }
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setShowConfirmPassword(!showConfirmPassword)
                    }
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-eatpur-dark focus:outline-none flex items-center justify-center"
                  >
                    {renderEyeIcon(showConfirmPassword)}
                  </button>
                </div>
                {errors.confirm_password && (
                  <p className="text-red-500 text-xs mt-1.5 ml-1 font-medium">
                    {errors.confirm_password}
                  </p>
                )}
              </div>

              {otpSent && (
                <div className="min-w-0 p-3 sm:p-4 rounded-2xl bg-eatpur-white-warm/80 border border-eatpur-green-dark/20 space-y-3">
                  <div className="text-center">
                    <p className="text-sm text-eatpur-dark mt-1">
                      Enter the <span className="font-bold">4-digit OTP</span>{" "}
                      sent to{" "}
                      <span className="font-semibold">
                        +91 {forgotForm.mobile}
                      </span>
                    </p>
                  </div>

                  <div
                    className="flex items-center justify-center gap-2 sm:gap-3 pt-1"
                    onPaste={handleOtpPaste}
                  >
                    {otpDigits.map((digit, index) => (
                      <input
                        key={index}
                        ref={(el) => (otpInputRefs.current[index] = el)}
                        type="text"
                        inputMode="numeric"
                        autoComplete={index === 0 ? "one-time-code" : "off"}
                        maxLength={index === 0 ? 4 : 1}
                        value={digit}
                        aria-label={`OTP Digit ${index + 1}`}
                        onChange={(e) => handleOtpChange(index, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(index, e)}
                        className={`w-11 h-12 sm:w-12 sm:h-14 text-center text-xl sm:text-2xl font-bold rounded-xl border-2 bg-white text-eatpur-dark shadow-sm outline-none transition-all ${
                          digit
                            ? "border-eatpur-green-dark ring-2 ring-eatpur-green-dark/15"
                            : "border-black/15 focus:border-eatpur-green-dark focus:ring-2 focus:ring-eatpur-green-dark/20"
                        }`}
                      />
                    ))}
                  </div>

                  {errors.otp_code && (
                    <p className="text-red-500 text-xs text-center font-medium">
                      {errors.otp_code}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 pt-1 text-xs">
                    <span className="text-eatpur-text-light">
                      Didn&apos;t receive the code?
                    </span>
                    <button
                      type="button"
                      disabled={resendTimer > 0 || isSubmitting}
                      onClick={handleSendForgotOtp}
                      className={`font-semibold ${
                        resendTimer > 0
                          ? "text-gray-400 cursor-not-allowed"
                          : "text-eatpur-green-dark hover:underline"
                      }`}
                    >
                      {resendTimer > 0
                        ? `Resend in ${resendTimer}s`
                        : "Resend OTP"}
                    </button>
                  </div>
                </div>
              )}

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-primary w-full py-3.5 text-base tracking-wide font-medium shadow-md disabled:opacity-60"
                >
                  {isSubmitting
                    ? "Please wait..."
                    : otpSent
                      ? "Verify OTP & Reset Password"
                      : "Send OTP"}
                </button>
              </div>
            </form>
          ) : (
            /* LOGIN & SIGNUP FORM */
            <form onSubmit={handleSubmit} className="space-y-5 font-sans">
              {/* Mobile / Username Input */}
              <div>
                <div className="relative w-full">
                  <input
                    type="text"
                    placeholder={
                      isLogin
                        ? "Mobile Number / Username / Email"
                        : "Enter 10-Digit Mobile Number"
                    }
                    value={isLogin ? form.username : form.mobile}
                    maxLength={isLogin ? undefined : 10}
                    inputMode={isLogin ? undefined : "numeric"}
                    autoComplete={isLogin ? "username" : "tel"}
                    readOnly={!isLogin && otpSent}
                    aria-label={
                      isLogin
                        ? "Mobile Number, Username, or Email"
                        : "Mobile Number"
                    }
                    className={`w-full p-3.5 rounded-xl border outline-none text-eatpur-dark placeholder:text-eatpur-text-light shadow-inner font-serif transition-colors ${
                      !isLogin && otpSent
                        ? "bg-green-50/60 border-eatpur-green-dark/40 pr-24 cursor-not-allowed"
                        : "bg-eatpur-white-warm border-black/10 focus:border-eatpur-green-dark"
                    }`}
                    onChange={(e) => {
                      const value = isLogin
                        ? e.target.value
                        : e.target.value.replace(/\D/g, "");
                      setForm((prev) => ({
                        ...prev,
                        [isLogin ? "username" : "mobile"]: value,
                      }));
                    }}
                  />
                  {!isLogin && otpSent && (
                    <button
                      type="button"
                      onClick={() => {
                        resetOtpState();
                        setSuccessMessage("");
                        setErrors({});
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-eatpur-green-dark hover:underline bg-white px-2.5 py-1 rounded-md border border-eatpur-green-dark/20"
                    >
                      Change
                    </button>
                  )}
                </div>
                {errors.username && (
                  <p className="text-red-500 text-xs mt-1.5 ml-1 font-medium">
                    {Array.isArray(errors.username)
                      ? errors.username[0]
                      : errors.username}
                  </p>
                )}
                {errors.mobile && (
                  <p className="text-red-500 text-xs mt-1.5 ml-1 font-medium">
                    {Array.isArray(errors.mobile)
                      ? errors.mobile[0]
                      : errors.mobile}
                  </p>
                )}
              </div>

              {/* Password Input */}
              <div>
                <div className="relative w-full">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={form.password}
                    placeholder={
                      isLogin
                        ? "Enter Your Password"
                        : "Choose Your Own Password"
                    }
                    className="w-full p-3.5 pr-12 rounded-xl bg-eatpur-white-warm border border-black/10 focus:border-eatpur-green-dark outline-none text-eatpur-dark placeholder:text-eatpur-text-light shadow-inner font-serif transition-colors"
                    onChange={(e) =>
                      setForm({ ...form, password: e.target.value })
                    }
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-eatpur-dark focus:outline-none flex items-center justify-center"
                  >
                    {renderEyeIcon(showPassword)}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-red-500 text-xs mt-1.5 ml-1 font-medium">
                    {Array.isArray(errors.password)
                      ? errors.password[0]
                      : errors.password}
                  </p>
                )}

                {isLogin && (
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs sm:justify-between">
                    <button
                      type="button"
                      onClick={() => {
                        const prefillMobile = /^\d{10}$/.test(
                          form.username.trim(),
                        )
                          ? form.username.trim()
                          : "";
                        setForgotForm({
                          mobile: prefillMobile,
                          new_password: "",
                          confirm_password: "",
                        });
                        resetOtpState();
                        setErrors({});
                        setSuccessMessage("");
                        setIsForgotPassword(true);
                      }}
                      className="whitespace-nowrap font-semibold text-red-500 hover:underline cursor-pointer"
                    >
                      Forgot Password?
                    </button>

                    <div className="flex items-center gap-1 whitespace-nowrap text-eatpur-green-dark">
                      <span>Don&apos;t have an account?</span>
                      <button
                        type="button"
                        onClick={() => {
                          setIsForgotPassword(false);
                          setIsLogin(false);
                          setIsEmailLocked(false);
                          resetOtpState();
                          setErrors({});
                          setSuccessMessage("");
                          navigate("/signup");
                        }}
                        className="font-semibold text-red-500 hover:underline cursor-pointer"
                      >
                        Sign Up
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* 4-Digit OTP Verification Box (Signup) */}
              {!isLogin && otpSent && (
                <div className="min-w-0 p-3 sm:p-4 rounded-2xl bg-eatpur-white-warm/80 border border-eatpur-green-dark/20 space-y-3">
                  <div className="text-center">
                    <p className="text-sm text-eatpur-dark mt-1">
                      Enter the <span className="font-bold">4-digit OTP</span>{" "}
                      sent to{" "}
                      <span className="font-semibold">+91 {form.mobile}</span>
                    </p>
                  </div>

                  {/* 4 Individual OTP Digit Boxes */}
                  <div
                    className="flex items-center justify-center gap-2 sm:gap-3 pt-1"
                    onPaste={handleOtpPaste}
                  >
                    {otpDigits.map((digit, index) => (
                      <input
                        key={index}
                        ref={(el) => (otpInputRefs.current[index] = el)}
                        type="text"
                        inputMode="numeric"
                        autoComplete={index === 0 ? "one-time-code" : "off"}
                        maxLength={index === 0 ? 4 : 1}
                        value={digit}
                        aria-label={`OTP Digit ${index + 1}`}
                        onChange={(e) => handleOtpChange(index, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(index, e)}
                        className={`w-11 h-12 sm:w-12 sm:h-14 text-center text-xl sm:text-2xl font-bold rounded-xl border-2 bg-white text-eatpur-dark shadow-sm outline-none transition-all ${
                          digit
                            ? "border-eatpur-green-dark ring-2 ring-eatpur-green-dark/15"
                            : "border-black/15 focus:border-eatpur-green-dark focus:ring-2 focus:ring-eatpur-green-dark/20"
                        }`}
                      />
                    ))}
                  </div>

                  {errors.otp_code && (
                    <p className="text-red-500 text-xs text-center font-medium">
                      {errors.otp_code}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 pt-1 text-xs">
                    <span className="text-eatpur-text-light">
                      Didn&apos;t receive the code?
                    </span>
                    <button
                      type="button"
                      disabled={resendTimer > 0 || isSubmitting}
                      onClick={handleSendOtp}
                      className={`font-semibold ${
                        resendTimer > 0
                          ? "text-gray-400 cursor-not-allowed"
                          : "text-eatpur-green-dark hover:underline"
                      }`}
                    >
                      {resendTimer > 0
                        ? `Resend in ${resendTimer}s`
                        : "Resend OTP"}
                    </button>
                  </div>
                </div>
              )}

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-primary w-full py-3.5 text-base tracking-wide font-medium shadow-md disabled:opacity-60"
                >
                  {isSubmitting
                    ? "Please wait..."
                    : isLogin
                      ? "Sign In"
                      : otpSent
                        ? "Verify OTP & Register"
                        : "Send OTP"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}