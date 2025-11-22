import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import {
  LiveKitRoom,
  useVoiceAssistant,
  BarVisualizer,
  RoomAudioRenderer,
  VoiceAssistantControlBar,
  DisconnectButton,
} from "@livekit/components-react";
import { Button } from "@/components/ui/button";
import { Loader2, X as CloseIcon } from "lucide-react";
import "@livekit/components-styles";
import "./styles.css";
import { useDispatch, useSelector } from "react-redux";
import { getLivekitToken } from "@/redux/Action/action";
import type { AppDispatch } from "@/redux/store";
import type { RootState } from "@/redux/Reducer/root-reducer";
import type { ScellcareLead } from "@/services/types";
import { toast } from "sonner";

type TokenResponse = { url: string; accessToken: string };

// Token creation now uses Redux thunk

export default function ScellcareVoice() {
  const { id } = useParams();
  const [connectionDetails, setConnectionDetails] = useState<TokenResponse | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(false);
  const [agentState, setAgentState] = useState("disconnected");
  const dispatch = useDispatch<AppDispatch>();
  const selectedLead = useSelector((state: RootState) => state.scellcare.selected) as ScellcareLead | null;

  const { leadId, mobileNumber } = useMemo(() => {
    const resolvedLeadId =
      selectedLead?.id ??
      (id && !Number.isNaN(Number(id)) ? Number(id) : id);
    return {
      leadId: resolvedLeadId,
      mobileNumber: selectedLead?.mobile_number,
    };
  }, [selectedLead, id]);

  const onConnect = useCallback(async () => {
    if (!leadId) {
      toast.error("Unable to determine lead ID for the call.");
      return;
    }
    if (!mobileNumber) {
      toast.error("Lead mobile number is missing.");
      return;
    }
    try {
      setIsLoading(true);
      const token = await (dispatch(getLivekitToken({ lead_id: leadId, mobile_number: mobileNumber })) as any);
      console.log("Token received:", token);
      if (!token?.url || !token?.accessToken) {
        throw new Error("Invalid token response: missing url or accessToken");
      }
      setConnectionDetails(token);
      console.log("Connection details set:", token);
    } catch (e) {
      console.error("Failed to get LiveKit token", e);
      toast.error((e as Error)?.message || "Failed to initiate voice call.");
      setIsLoading(false);
    }
  }, [leadId, mobileNumber, dispatch]);
  
  useEffect(() => {
    console.log("Connection Details:", connectionDetails);
    console.log("Agent State:", agentState);
  }, [connectionDetails, agentState]);

  return (
    <div className="w-full">
      <LiveKitRoom
        token={connectionDetails?.accessToken}
        serverUrl={connectionDetails?.url}
        connect={connectionDetails !== undefined}
        audio={true}
        video={false}
        onMediaDeviceFailure={onDeviceFailure}
        onDisconnected={() => setConnectionDetails(undefined)}
        className="items-center justify-center flex flex-col gap-3 w-full"
      >
        <VoiceVisualizer onStateChange={setAgentState} />
        <Controls 
          onConnect={onConnect} 
          state={agentState} 
          loading={isLoading}
          hasConnection={!!connectionDetails}
        />
        <RoomAudioRenderer />
      </LiveKitRoom>
    </div>
  );
}

function VoiceVisualizer({ onStateChange }: { onStateChange: (s: string) => void }) {
  const { state, audioTrack } = useVoiceAssistant();
  useEffect(() => {
    console.log("VoiceVisualizer - State changed to:", state);
    onStateChange(state);
  }, [state, onStateChange]);
  return (
    <div className="h-[160px] w-full">
      <BarVisualizer state={state} barCount={5} trackRef={audioTrack} className="agent-visualizer" />
    </div>
  );
}

function Controls({ 
  onConnect, 
  state, 
  loading, 
  hasConnection 
}: { 
  onConnect: () => void; 
  state: string; 
  loading: boolean;
  hasConnection?: boolean;
}) {
  console.log("Controls - Current state:", state, "Loading:", loading, "HasConnection:", hasConnection);
  
  // Show buttons when state is any connected state (speaking, listening, thinking, etc.)
  // OR when we have connection details (fallback in case state doesn't update)
  const isConnected = (state !== "disconnected" && state !== "connecting") || (hasConnection && state !== "disconnected");
  
  return (
    <div className="relative h-[72px] w-full flex items-center justify-center">
      {state === "disconnected" && !hasConnection && (
        <Button onClick={onConnect} disabled={loading}>
          {loading ? (
            <span className="flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Obtaining Access…</span>
          ) : (
            "Start Call"
          )}
        </Button>
      )}
      {(state === "connecting" || (loading && hasConnection)) && (
        <div className="flex items-center gap-2 bg-muted rounded-md p-2 text-sm">
          <Loader2 className="h-4 w-4 animate-spin" /> Connecting to your Lead…
        </div>
      )}
      {isConnected && (
        <div className="flex items-center gap-2 bg-muted rounded-md p-2">
          <VoiceAssistantControlBar controls={{ leave: false }} className="p-0" />
          <DisconnectButton className="flex items-center justify-center h-8 w-8 p-0 hover:bg-muted-foreground/10 rounded">
            <CloseIcon className="h-4 w-4" />
          </DisconnectButton>
        </div>
      )}
    </div>
  );
}

function onDeviceFailure(error: unknown) {
  console.error(error);
  alert(
    "Error acquiring microphone permissions. Please grant access and reload the tab"
  );
}