import { useState } from "react";
import { Search, Eye, Calendar } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const mockPayouts = [
  {
    id: "TXN-2024-001",
    date: "2024-01-15",
    paymentStatus: "Completed",
    paidBy: "John Doe",
    paymentType: "UPI",
    category: "ScellCare",
    amount: "₹50,000",
    referenceNo: "REF-SC-001"
  },
  {
    id: "TXN-2024-002",
    date: "2024-01-18",
    paymentStatus: "Pending",
    paidBy: "Jane Smith",
    paymentType: "Bank Transfer",
    category: "Pregen",
    amount: "₹75,000",
    referenceNo: "REF-PG-002"
  },
  {
    id: "TXN-2024-003",
    date: "2024-01-20",
    paymentStatus: "Completed",
    paidBy: "Robert Johnson",
    paymentType: "Credit Card",
    category: "ScellCare",
    amount: "₹60,000",
    referenceNo: "REF-SC-003"
  },
  {
    id: "TXN-2024-004",
    date: "2024-01-22",
    paymentStatus: "Failed",
    paidBy: "Sarah Williams",
    paymentType: "UPI",
    category: "Pregen",
    amount: "₹45,000",
    referenceNo: "REF-PG-004"
  },
];

const getStatusColor = (status: string) => {
  switch (status.toLowerCase()) {
    case "completed":
      return "bg-success/10 text-success hover:bg-success/20";
    case "pending":
      return "bg-warning/10 text-warning hover:bg-warning/20";
    case "failed":
      return "bg-destructive/10 text-destructive hover:bg-destructive/20";
    default:
      return "bg-muted text-muted-foreground";
  }
};

export default function Payouts() {
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const filteredPayouts = mockPayouts.filter((payout) => {
    const matchesSearch =
      payout.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      payout.paidBy.toLowerCase().includes(searchQuery.toLowerCase()) ||
      payout.referenceNo.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesCategory = categoryFilter === "all" || payout.category === categoryFilter;
    const matchesStatus = statusFilter === "all" || payout.paymentStatus.toLowerCase() === statusFilter.toLowerCase();

    return matchesSearch && matchesCategory && matchesStatus;
  });

  return (
    <div className="p-4 lg:p-8 space-y-6 animate-fade-in">
      {/* Breadcrumb */}
      <div className="text-sm text-muted-foreground">
        <Link to="/settings" className="hover:text-foreground">Settings</Link> &gt;{" "}
        <span className="text-foreground font-medium">Payouts</span>
      </div>

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Payouts</h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-1">
            View and manage payment transactions
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by transaction ID, name, or reference..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            <SelectItem value="ScellCare">ScellCare</SelectItem>
            <SelectItem value="Pregen">Pregen</SelectItem>
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="failed">Failed</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Desktop Table View */}
      <Card className="hidden lg:block">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/50 border-b">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">Transaction ID</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">Date</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">Paid By</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">Amount</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">Payment Type</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">Category</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">Status</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-foreground">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredPayouts.map((payout) => (
                  <tr key={payout.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-6 py-4 text-sm font-medium text-foreground">{payout.id}</td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4" />
                        {payout.date}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">{payout.paidBy}</td>
                    <td className="px-6 py-4 text-sm font-semibold text-foreground">{payout.amount}</td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">{payout.paymentType}</td>
                    <td className="px-6 py-4 text-sm">
                      <Badge variant="outline">{payout.category}</Badge>
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <Badge className={getStatusColor(payout.paymentStatus)}>
                        {payout.paymentStatus}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link to={`/settings/payouts/view/${payout.id}`}>
                        <Button variant="ghost" size="sm">
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Mobile Card View */}
      <div className="lg:hidden space-y-4">
        {filteredPayouts.map((payout) => (
          <Card key={payout.id}>
            <CardContent className="p-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold text-foreground">{payout.id}</h3>
                    <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {payout.date}
                    </p>
                  </div>
                  <Badge className={getStatusColor(payout.paymentStatus)}>
                    {payout.paymentStatus}
                  </Badge>
                </div>
                <div className="text-sm space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Paid By:</span>
                    <span className="font-medium">{payout.paidBy}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Amount:</span>
                    <span className="font-semibold text-foreground">{payout.amount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Payment Type:</span>
                    <span className="font-medium">{payout.paymentType}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Category:</span>
                    <Badge variant="outline">{payout.category}</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Reference:</span>
                    <span className="font-medium">{payout.referenceNo}</span>
                  </div>
                </div>
                <Link to={`/settings/payouts/view/${payout.id}`} className="block">
                  <Button variant="outline" size="sm" className="w-full">
                    <Eye className="h-4 w-4 mr-1" />
                    View Details
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
