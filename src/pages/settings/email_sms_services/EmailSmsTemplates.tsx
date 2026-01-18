import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { FileText, Plus, Search, Edit, Trash2, Loader2, Calendar as CalendarIcon, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useToast } from "@/hooks/use-toast";
import { useDispatch, useSelector } from "react-redux";
import { listNotificationTemplates, deleteNotificationTemplate, updateNotificationTemplate } from "@/redux/Action/action";
import type { RootState } from "@/redux/Reducer/root-reducer";
import type { AppDispatch } from "@/redux/store";
import { format } from "date-fns";
import type { DateRange } from "react-day-picker";

interface Template {
  id: number;
  template_category: string;
  subject: string;
  message_type: string;
  create_date: string;
  status: boolean;
}

export default function EmailSmsTemplates() {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const { toast } = useToast();
  
  const templates = useSelector((state: RootState) => state.notificationTemplate?.list) || [];
  const loading = useSelector((state: RootState) => state.notificationTemplate?.loading || false);
  const error = useSelector((state: RootState) => state.notificationTemplate?.error);
  
  const [searchQuery, setSearchQuery] = useState("");
  const [messageTypeFilter, setMessageTypeFilter] = useState<string>("all");
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);

  // Initial load - fetch without date filters
  useEffect(() => {
    const params: any = {
      per_page: 10,
    };

    if (searchQuery.trim()) {
      params.search = searchQuery.trim();
    }

    if (messageTypeFilter !== "all") {
      params.message_type = messageTypeFilter.toUpperCase();
    }

    // Don't include date filters in initial load
    dispatch(listNotificationTemplates(params) as any);
  }, [dispatch, searchQuery, messageTypeFilter]);

  // Auto-fetch when date range is complete (both dates selected)
  useEffect(() => {
    if (dateRange?.from && dateRange?.to) {
      // Close the popover when both dates are selected
      setIsDatePickerOpen(false);
      
      const params: any = {
        per_page: 10,
      };

      if (searchQuery.trim()) {
        params.search = searchQuery.trim();
      }

      if (messageTypeFilter !== "all") {
        params.message_type = messageTypeFilter.toUpperCase();
      }

      // Add date filters only when both dates are selected
      params.from_date = format(dateRange.from, "yyyy-MM-dd");
      params.to_date = format(dateRange.to, "yyyy-MM-dd");

      dispatch(listNotificationTemplates(params) as any);
    }
  }, [dateRange, dispatch, searchQuery, messageTypeFilter]);

  useEffect(() => {
    if (error) {
      toast({
        title: "Error",
        description: error,
        variant: "destructive",
      });
    }
  }, [error, toast]);

  const handleAddTemplate = () => {
    navigate("/settings/email-sms-services/templates/create");
  };

  const handleEdit = (id: number) => {
    navigate(`/settings/email-sms-services/templates/edit/${id}`);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this template?")) return;
    
    try {
      await dispatch(deleteNotificationTemplate(id) as any);
      toast({
        title: "Success",
        description: "Template deleted successfully",
      });
      // Refetch with current filters
      const params: any = { per_page: -1 };
      if (searchQuery.trim()) params.search = searchQuery.trim();
      if (messageTypeFilter !== "all") params.message_type = messageTypeFilter.toUpperCase();
      if (dateRange?.from && dateRange?.to) {
        params.from_date = format(dateRange.from, "yyyy-MM-dd");
        params.to_date = format(dateRange.to, "yyyy-MM-dd");
      }
      dispatch(listNotificationTemplates(params) as any);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete template",
        variant: "destructive",
      });
    }
  };

  const handleToggleStatus = async (template: any) => {
    try {
      const newStatus = template.is_active === false ? true : false;
      await dispatch(updateNotificationTemplate(template.id, { is_active: newStatus }) as any);
      toast({
        title: "Success",
        description: `Template ${newStatus ? "activated" : "deactivated"} successfully`,
      });
      // Refetch with current filters
      const params: any = { per_page: -1 };
      if (searchQuery.trim()) params.search = searchQuery.trim();
      if (messageTypeFilter !== "all") params.message_type = messageTypeFilter.toUpperCase();
      if (dateRange?.from && dateRange?.to) {
        params.from_date = format(dateRange.from, "yyyy-MM-dd");
        params.to_date = format(dateRange.to, "yyyy-MM-dd");
      }
      dispatch(listNotificationTemplates(params) as any);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update template status",
        variant: "destructive",
      });
    }
  };

  // Templates are already filtered by API, so use them directly
  const filteredTemplates = templates;

  const formatDate = (dateString: string) => {
    if (!dateString) return "-";
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" });
    } catch {
      return dateString;
    }
  };

  return (
    <div className="space-y-6">
      {/* Action Bar */}
      <div className="flex flex-col sm:flex-row gap-4">
            <Button onClick={handleAddTemplate} className="w-full sm:w-auto">
              <Plus className="h-4 w-4 mr-2" />
              ADD TEMPLATE
            </Button>
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by Title"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={messageTypeFilter} onValueChange={setMessageTypeFilter}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Message type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="email">Email</SelectItem>
                <SelectItem value="sms">SMS</SelectItem>
                <SelectItem value="both">Both</SelectItem>
              </SelectContent>
            </Select>
            <div className="relative w-full sm:w-[250px]">
              <Popover open={isDatePickerOpen} onOpenChange={setIsDatePickerOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left font-normal pr-8"
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {dateRange?.from ? (
                      dateRange.to ? (
                        <>
                          {format(dateRange.from, "LLL dd, y")} -{" "}
                          {format(dateRange.to, "LLL dd, y")}
                        </>
                      ) : (
                        format(dateRange.from, "LLL dd, y")
                      )
                    ) : (
                      <span>Pick a date range</span>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    initialFocus
                    mode="range"
                    defaultMonth={dateRange?.from}
                    selected={dateRange}
                    onSelect={setDateRange}
                    numberOfMonths={1}
                    disabled={(date) => date > new Date()}
                  />
                </PopoverContent>
              </Popover>
              {dateRange?.from && dateRange?.to && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute right-1 top-1/2 -translate-y-1/2 h-6 w-6"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDateRange(undefined);
                    // Refetch without date filters when cleared
                    const params: any = {
                      per_page: -1,
                    };
                    if (searchQuery.trim()) {
                      params.search = searchQuery.trim();
                    }
                    if (messageTypeFilter !== "all") {
                      params.message_type = messageTypeFilter.toUpperCase();
                    }
                    dispatch(listNotificationTemplates(params) as any);
                  }}
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>

      {/* Templates Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : filteredTemplates.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No templates found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Template Title</TableHead>
                    <TableHead>Message Type</TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead>Create Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTemplates.map((template: any) => (
                    <TableRow key={template.id}>
                      <TableCell className="font-medium">{template.template_category || "-"}</TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {template.message_type?.toUpperCase() || "BOTH"}
                        </Badge>
                      </TableCell>
                      <TableCell className="max-w-xs truncate">{template.subject || "-"}</TableCell>
                      <TableCell>{formatDate(template.createdAt)}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={template.is_active !== false}
                            onCheckedChange={() => handleToggleStatus(template)}
                          />
                          {template.is_active !== false ? (
                            <Badge variant="default" className="bg-green-500">
                              Active
                            </Badge>
                          ) : (
                            <Badge variant="default" className="bg-red-500">
                              Inactive
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEdit(template.id)}
                          >
                            <Edit className="h-4 w-4 text-blue-600" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(template.id)}
                          >
                            <Trash2 className="h-4 w-4 text-red-600" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
