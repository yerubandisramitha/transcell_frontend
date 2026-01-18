import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { MessageSquare, Loader2, ExternalLink, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useDispatch, useSelector } from "react-redux";
import { listUserServerSettings } from "@/redux/Action/action";
import type { RootState } from "@/redux/Reducer/root-reducer";
import type { AppDispatch } from "@/redux/store";
import type { UserServerSettings } from "@/services/types/userServerSettings";

export default function SMSConfiguration() {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const { toast } = useToast();
  
  const smsProviders = useSelector((state: RootState) => state.userServerSettings?.list) || [];
  const loading = useSelector((state: RootState) => state.userServerSettings?.loading || false);
  const error = useSelector((state: RootState) => state.userServerSettings?.error);

  // Separate active and inactive providers
  const activeProviders = smsProviders.filter(provider => provider.is_active);
  const inactiveProviders = smsProviders.filter(provider => !provider.is_active);

  // Fetch SMS providers on component mount
  useEffect(() => {
    dispatch(listUserServerSettings({ 
      setting_type: "SMS",
      per_page: 100,
      page_no: 1
    }) as any);
  }, [dispatch]);

  useEffect(() => {
    if (error) {
      toast({ title: "Error", description: error, variant: "destructive" });
    }
  }, [error, toast]);

  const handleProviderClick = (provider: UserServerSettings) => {
    navigate(`/settings/email-sms-services/sms/configure/${provider.code}`);
  };

  return (
    <div className="space-y-6 pb-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/20 rounded-lg flex items-center justify-center">
          <MessageSquare className="h-6 w-6 text-blue-600 dark:text-blue-400" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-foreground">SMS Service provider</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Integrate our developer-friendly SMS API to send and receive text messages. Our distributed carrier network and intelligent routing ensure the highest delivery and lowest latency.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <>
          {/* Active Now Section */}
          {activeProviders.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-green-600 dark:text-green-400">Active Now</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {activeProviders.map((provider) => (
                  <Card 
                    key={provider.id} 
                    className="cursor-pointer hover:shadow-lg transition-all border-green-200 dark:border-green-800"
                    onClick={() => handleProviderClick(provider)}
                  >
                    <CardHeader className="pb-3">
                      <div className="flex flex-col items-center text-center space-y-3">
                        {provider.logo ? (
                          <div className="w-20 h-20 rounded-lg border-2 border-green-500 flex items-center justify-center bg-white dark:bg-gray-800">
                            <img 
                              src={provider.logo} 
                              alt={provider.name}
                              className="h-16 w-16 object-contain"
                            />
                          </div>
                        ) : (
                          <div className="w-20 h-20 rounded-lg border-2 border-green-500 flex items-center justify-center bg-white dark:bg-gray-800">
                            <MessageSquare className="h-10 w-10 text-green-600" />
                          </div>
                        )}
                        <div>
                          <CardTitle className="text-base">{provider.name}</CardTitle>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="flex justify-center">
                        <Badge variant="default" className="bg-green-500">
                          Active Now
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* All SMS Service Provider Section */}
          {inactiveProviders.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-foreground">All SMS Service provider</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {inactiveProviders.map((provider) => (
                  <Card 
                    key={provider.id} 
                    className="cursor-pointer hover:shadow-lg transition-all"
                    onClick={() => handleProviderClick(provider)}
                  >
                    <CardHeader className="pb-3">
                      <div className="flex flex-col items-center text-center space-y-3">
                        {provider.logo ? (
                          <div className="w-20 h-20 rounded-lg border-2 border-gray-200 dark:border-gray-700 flex items-center justify-center bg-white dark:bg-gray-800">
                            <img 
                              src={provider.logo} 
                              alt={provider.name}
                              className="h-16 w-16 object-contain"
                            />
                          </div>
                        ) : (
                          <div className="w-20 h-20 rounded-lg border-2 border-gray-200 dark:border-gray-700 flex items-center justify-center bg-white dark:bg-gray-800">
                            <MessageSquare className="h-10 w-10 text-gray-600 dark:text-gray-400" />
                          </div>
                        )}
                        <div>
                          <CardTitle className="text-base">{provider.name}</CardTitle>
                        </div>
                      </div>
                    </CardHeader>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {smsProviders.length === 0 && !loading && (
            <div className="text-center py-12">
              <div className="mx-auto w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
                <MessageSquare className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">No SMS Providers Found</h3>
              <p className="text-muted-foreground">
                SMS service providers will appear here once they are configured.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
