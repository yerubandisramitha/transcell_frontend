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
import { toast } from "sonner";
import { Mail, KeyRound } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { sendOTP, verifyOTP } from "@/redux/Action/action";
import type { AppDispatch } from "@/redux/store";
import type { RootState } from "@/redux/Reducer/root-reducer";

const LoginMethod = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const authLoading = useSelector((state: RootState) => state.auth.loading);
  const authError = useSelector((state: RootState) => state.auth.error);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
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

  const departments = [
    "Master",
    "Admin",
    "Sales head",
    "Accounts",
    "Counsellor",
    "Tele caller",
    "Sales executive",
    "Channel Partner",
    "Transvidan Technical",
    "Scellcare Technical",
    "Relationship Manager",
    "Scellcare Lead"
  ];

  const handleSendOTP = async () => {
    if (!email || !department) {
      toast.error("Please enter email and select department");
      return;
    }

    setIsLoading(true);

    try {
      const response = await dispatch(sendOTP({
        email: email,
        role: department,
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
        role: department,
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
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md p-8 space-y-6 shadow-lg">
        <div className="text-center space-y-6">
          <h1 className="text-3xl font-bold tracking-tight">
            <span className="text-foreground">TRAN</span>
            <span className="text-primary">SCELL</span>
          </h1>

          <div className="space-y-6 pt-4">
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
                  disabled={otpSent}
                  className="h-12 pl-10"
                />
              </div>
            </div>

            <div className="space-y-2 text-left">
              <Label htmlFor="department" className="text-muted-foreground">Select Department</Label>
              <Select value={department} onValueChange={setDepartment} disabled={otpSent}>
                <SelectTrigger className="h-12" disabled={otpSent}>
                  <SelectValue placeholder="Select department" />
                </SelectTrigger>
                <SelectContent className="max-h-[250px] overflow-y-auto">
                  {departments.map((dept) => (
                    <SelectItem key={dept} value={dept}>
                      {dept}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {otpSent && (
              <div className="space-y-2 text-left">
                <div className="flex justify-between items-center">
                  <Label htmlFor="otp" className="text-muted-foreground">Enter OTP:</Label>
                  <button
                    type="button"
                    onClick={handleResendOTP}
                    disabled={resendTimer > 0}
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

            <div className="flex items-center justify-between pt-4">
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="keep-logged-in" 
                  checked={keepLoggedIn}
                  onCheckedChange={(checked) => setKeepLoggedIn(checked as boolean)}
                  disabled={otpSent}
                />
                <label
                  htmlFor="keep-logged-in"
                  className={`text-sm text-muted-foreground ${otpSent ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
                >
                  Keep me logged in
                </label>
              </div>

              {!otpSent ? (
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
              )}
            </div>
          </div>
        </div>
      </Card>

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
