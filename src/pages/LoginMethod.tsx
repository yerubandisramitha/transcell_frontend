import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { api } from "@/services/api";

const LoginMethod = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [department, setDepartment] = useState("");
  const [keepLoggedIn, setKeepLoggedIn] = useState(false);
  const [showHospitalDialog, setShowHospitalDialog] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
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
    "Relationship Manager"
  ];

  const handleLogin = async () => {
    if (!username || !password || !department) {
      toast.error("Please fill in all fields");
      return;
    }

    setIsLoading(true);

    try {
      // Call the login API with the specified payload structure
      const response = await api.auth.login({
        user_name: username,
        password: password,
        role: department.toUpperCase(),
        keep_logged_in: keepLoggedIn,
      });

      // Extract user data from response
      const userData = {
        id: response.data.id,
        role: response.data.role || department,
        name: response.data.name,
        email: response.data.email || username,
        mobile_number: response.data.mobile_number || "",
      };

      // Store auth data using context
      login(userData, response.data.token, keepLoggedIn);

      toast.success(response.meta.message || "Login successful");

      // Navigate based on department
      if (department === "Master") {
        setShowHospitalDialog(true);
      } else {
        navigate("/");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Login failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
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
            <span className="text-foreground">TRANS</span>
            <span className="text-primary">SCELL</span>
          </h1>

          <div className="space-y-6 pt-4">
            <div className="space-y-2 text-left">
              <Label htmlFor="username" className="text-muted-foreground">Username:</Label>
              <Input
                id="username"
                type="text"
                placeholder=""
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="h-12"
              />
            </div>

            <div className="space-y-2 text-left">
              <div className="flex justify-between items-center">
                <Label htmlFor="password" className="text-muted-foreground">Password:</Label>
                <button className="text-xs text-muted-foreground hover:text-foreground">
                  Forgot your password?
                </button>
              </div>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder=""
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleLogin()}
                  className="h-12 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-2 text-left">
              <Label htmlFor="department" className="text-muted-foreground">Select Department</Label>
              <Select value={department} onValueChange={setDepartment}>
                <SelectTrigger className="h-12">
                  <SelectValue placeholder="Select department" />
                </SelectTrigger>
                <SelectContent>
                  {departments.map((dept) => (
                    <SelectItem key={dept} value={dept}>
                      {dept}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between pt-4">
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="keep-logged-in" 
                  checked={keepLoggedIn}
                  onCheckedChange={(checked) => setKeepLoggedIn(checked as boolean)}
                />
                <label
                  htmlFor="keep-logged-in"
                  className="text-sm text-muted-foreground cursor-pointer"
                >
                  Keep me logged in
                </label>
              </div>

              <Button
                onClick={handleLogin}
                disabled={!username || !password || !department || isLoading}
                className="px-8 bg-primary hover:bg-primary/90"
              >
                {isLoading ? "Logging in..." : "Login"}
              </Button>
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
