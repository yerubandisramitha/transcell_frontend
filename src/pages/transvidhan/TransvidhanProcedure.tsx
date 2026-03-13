import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function TransvidhanProcedure() {
  return (
    <div className="min-h-screen p-3 sm:p-4 lg:p-8 flex items-center justify-center">
      <Card className="max-w-md w-full">
        <CardHeader>
          <CardTitle className="text-center text-lg sm:text-xl">
            Procedure
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-center">
          <p className="text-sm sm:text-base text-muted-foreground">
            Coming soon
          </p>
          <p className="text-xs sm:text-sm text-muted-foreground">
            The TransVidhan procedure workflow will be available here.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

