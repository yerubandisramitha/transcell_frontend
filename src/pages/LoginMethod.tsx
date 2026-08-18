import { useState } from "react";
import React from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Mail, KeyRound, User, Lock } from "lucide-react"; // Imported User icon for fallback
import { useDispatch, useSelector } from "react-redux";
import { sendOTP, verifyOTP, login } from "@/redux/Action/action";
import type { AppDispatch } from "@/redux/store";
import type { RootState } from "@/redux/Reducer/root-reducer";

const LoginMethod = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const authLoading = useSelector((state: RootState) => state.auth.loading);
  const authError = useSelector((state: RootState) => state.auth.error);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [loginMethod, setLoginMethod] = useState<"otp" | "password">("otp");
  // Store backend role code (e.g. "ADMIN", "PREGEN_TECHNICAL") as the value
  const [department, setDepartment] = useState("");
  const [keepLoggedIn, setKeepLoggedIn] = useState(false);
  const [showHospitalDialog, setShowHospitalDialog] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [hospitalData, setHospitalData] = useState({
    name: "",
    address: "",
    phone: "",
    email: ""
  });

  const departments: Array<{ label: string; value: string }> = [
    { label: "Client-Scellcare", value: "SCELLCARE_LEAD" },
    { label: "Pregen", value: "PREGEN" },
    // { label: "Transvidhan Hospital", value: "TRANSVIDHAN_HOSPITAL"},
    { label: "Master", value: "MASTER" },
    { label: "Admin", value: "ADMIN" },
    { label: "Sales executive", value: "SALES_EXECUTIVE" },
    { label: "Pregen Admin", value: "PREGEN_ADMIN" },
    { label: "Sales head", value: "SALES_HEAD" },
    { label: "Accounts", value: "ACCOUNTS" },
    { label: "Counsellor", value: "COUNSELLOR" },
    { label: "Tele caller", value: "TELE_CALLER" },
    { label: "Channel Partner", value: "CHANNEL_PARTNER" },
    { label: "Scellcare Technical", value: "SCELLCARE_TECHNICAL" },
    { label: "Pregen Technical", value: "PREGEN_TECHNICAL" },
    { label: "Transvidan Technical", value: "TRANSVIDAN_TECHNICAL" },
    { label: "Relationship Manager", value: "RELATIONSHIP_MANAGER" },
    { label: "Territory Manager", value: "TERRITORY_MANAGER" },
  ];

  const handleSendOTP = async () => {
    if (!email) {
      toast.error("Please enter your email address");
      return;
    }

    if (!department) {
      toast.error("Please select your department");
      return;
    }

    setIsLoading(true);

    try {
      const response = await dispatch(sendOTP({
        email: email,
        role: department, // send backend role code
      }) as any);

      toast.success(response?.meta?.message || "OTP sent to your email");
      setOtpSent(true);
      setResendTimer(60); // 60 seconds countdown
    } catch (error) {
      toast.error(error instanceof Error ? error.message : authError || "Failed to send OTP");
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOTP = async () => {
    if (!otp) {
      toast.error("Please enter the OTP");
      return;
    }

    setIsLoading(true);

    try {
      const response = await dispatch(verifyOTP({
        email: email,
        otp: otp,
        role: department, // send backend role code
        keep_logged_in: keepLoggedIn,
      }) as any);

      toast.success(response?.meta?.message || "Login successful");

      window.location.href = "/dashboard";
    } catch (error) {
      toast.error(error instanceof Error ? error.message : authError || "Invalid OTP. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  // Countdown timer for resend OTP
  React.useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendTimer]);

  const handlePasswordLogin = async () => {
    if (!email) {
      toast.error("Please enter your email address");
      return;
    }

    if (!password) {
      toast.error("Please enter your password");
      return;
    }

    if (!department) {
      toast.error("Please select your department");
      return;
    }

    setIsLoading(true);

    try {
      const response = await dispatch(login({
        user_name: email,
        password: password,
        role: department, // send backend role code
        keep_logged_in: keepLoggedIn,
      }) as any);

      toast.success(response?.meta?.message || "Login successful");
      window.location.href = "/dashboard";
    } catch (error) {
      toast.error(error instanceof Error ? error.message : authError || "Invalid credentials. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOTP = async () => {
    if (resendTimer > 0) return;
    await handleSendOTP();
  };

  const handleHospitalSubmit = () => {
    console.log("Hospital details:", hospitalData);
    setShowHospitalDialog(false);
    navigate("/");
  };

  return (
    <div className="min-h-screen flex flex-col bg-background p-4">
      <div className="flex flex-1 items-center justify-center">
        <Card className="w-full max-w-md p-8 space-y-6 shadow-lg">
          <div className="text-center space-y-2">
            <img
              src="./transcellLogo.png"
              alt="Transcell Biosciences"
              className="h-10 w-auto mx-auto object-contain"
            />
            <p className="text-lg text-muted-foreground">Sign in to your account</p>
          </div>

          <div className="space-y-2 pt-4">
            {/* Email Input Field */}
            <div className="space-y-2 text-left">
              <div className="flex justify-between items-center">
                <Label htmlFor="email" className="text-muted-foreground">Email Address:</Label>
                {otpSent && (
                  <button
                    type="button"
                    onClick={() => {
                      setOtpSent(false);
                      setOtp("");
                      setResendTimer(0);
                    }}
                    className="text-xs text-primary hover:underline"
                  >
                    Change Email
                  </button>
                )}
              </div>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={otpSent && loginMethod === "otp"}
                  className="h-12 pl-10"
                />
              </div>
            </div>

            {/* Department Select Field */}
            <div className="space-y-2 text-left">
              <Label htmlFor="department" className="text-muted-foreground">Select Department</Label>
              <Select value={department} onValueChange={setDepartment} disabled={otpSent && loginMethod === "otp"}>
                <SelectTrigger className="h-12" disabled={otpSent && loginMethod === "otp"}>
                  <SelectValue placeholder="Select department" />
                </SelectTrigger>
                <SelectContent className="max-h-[250px] overflow-y-auto">
                  {departments.map((dept) => (
                    <SelectItem key={dept.value} value={dept.value}>
                      {dept.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Login Method Switch */}
            <div className="space-y-2 text-left">
              <div className="flex items-center justify-between">
                <Label className="text-muted-foreground">Login Method:</Label>
                <div className="flex items-center space-x-2">
                  <span className={`text-sm ${loginMethod === "otp" ? "text-primary" : "text-muted-foreground"}`}>OTP</span>
                  <Switch
                    checked={loginMethod === "password"}
                    onCheckedChange={(checked) => {
                      setLoginMethod(checked ? "password" : "otp");
                      setOtpSent(false);
                      setOtp("");
                      setPassword("");
                      setResendTimer(0);
                    }}
                    disabled={isLoading}
                  />
                  <span className={`text-sm ${loginMethod === "password" ? "text-primary" : "text-muted-foreground"}`}>Password</span>
                </div>
              </div>
            </div>

            {/* Password Input Field (Shows only when password method is selected) */}
            {loginMethod === "password" && (
              <div className="space-y-2 text-left">
                <Label htmlFor="password" className="text-muted-foreground">Password:</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handlePasswordLogin()}
                    className="h-12 pl-10"
                    disabled={isLoading}
                  />
                </div>
              </div>
            )}

            {/* OTP Input Field (Shows only after OTP is sent and OTP method is selected) */}
            {loginMethod === "otp" && otpSent && (
              <div className="space-y-2 text-left">
                <div className="flex justify-between items-center">
                  <Label htmlFor="otp" className="text-muted-foreground">Enter OTP:</Label>
                  <button
                    type="button"
                    onClick={handleResendOTP}
                    disabled={resendTimer > 0 || isLoading}
                    className="text-xs text-muted-foreground hover:text-foreground disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {resendTimer > 0 ? `Resend in ${resendTimer}s` : "Resend OTP"}
                  </button>
                </div>
                <div className="relative">
                  <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="otp"
                    type="text"
                    placeholder="Enter 6-digit OTP"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    onKeyDown={(e) => e.key === "Enter" && handleVerifyOTP()}
                    className="h-12 pl-10"
                    maxLength={6}
                  />
                </div>
              </div>
            )}

            {/* Action Buttons and Keep Logged In Checkbox */}
            <div className="flex items-center justify-between pt-4">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="keep-logged-in"
                  checked={keepLoggedIn}
                  onCheckedChange={(checked) => setKeepLoggedIn(checked as boolean)}
                  disabled={loginMethod === "otp" && otpSent}
                />
                <label
                  htmlFor="keep-logged-in"
                  className={cn(
                    "text-sm text-muted-foreground",
                    loginMethod === "otp" && otpSent ? "cursor-not-allowed opacity-70" : "cursor-pointer"
                  )}
                >
                  Keep me logged in
                </label>
              </div>

              {loginMethod === "otp" ? (
                !otpSent ? (
                  <Button
                    onClick={handleSendOTP}
                    disabled={!email || !department || isLoading}
                    className="px-8 bg-primary hover:bg-primary/90"
                  >
                    {isLoading ? "Sending OTP..." : "Send OTP"}
                  </Button>
                ) : (
                  <Button
                    onClick={handleVerifyOTP}
                    disabled={!otp || isLoading}
                    className="px-8 bg-primary hover:bg-primary/90"
                  >
                    {isLoading ? "Verifying..." : "Verify & Login"}
                  </Button>
                )
              ) : (
                <Button
                  onClick={handlePasswordLogin}
                  disabled={!email || !password || !department || isLoading}
                  className="px-8 bg-primary hover:bg-primary/90"
                >
                  {isLoading ? "Logging in..." : "Login"}
                </Button>
              )}
            </div>
          </div>
        </Card>
      </div>

      <p className="pt-4 text-center text-xs text-muted-foreground">
        By accessing or using this website, you agree to our Terms &amp; Conditions. For complete details, please visit our main website:{" "}
        <a
          href="https://www.transcell.in"
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-foreground"
        >
          www.transcell.in
        </a>
      </p>

      <Dialog open={showHospitalDialog} onOpenChange={setShowHospitalDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Hospital Details</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="hospital-name">Hospital Name</Label>
              <Input
                id="hospital-name"
                value={hospitalData.name}
                onChange={(e) => setHospitalData({ ...hospitalData, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="hospital-address">Address</Label>
              <Input
                id="hospital-address"
                value={hospitalData.address}
                onChange={(e) => setHospitalData({ ...hospitalData, address: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="hospital-phone">Phone Number</Label>
              <Input
                id="hospital-phone"
                value={hospitalData.phone}
                onChange={(e) => setHospitalData({ ...hospitalData, phone: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="hospital-email">Email</Label>
              <Input
                id="hospital-email"
                type="email"
                value={hospitalData.email}
                onChange={(e) => setHospitalData({ ...hospitalData, email: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowHospitalDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleHospitalSubmit}>
              Submit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default LoginMethod;