import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Calendar, Clock, Coins } from "lucide-react";

interface BookMeetingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onMeetingBooked: () => void;
  skill: {
    id: string;
    skill_name: string;
    user_id: string;
    profiles?: {
      full_name: string;
    };
  };
  userCredits: number;
}

const BookMeetingDialog = ({ open, onOpenChange, onMeetingBooked, skill, userCredits }: BookMeetingDialogProps) => {
  const [scheduledAt, setScheduledAt] = useState("");
  const [duration, setDuration] = useState("60");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const creditsCost = parseInt(duration);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!scheduledAt || !duration) {
      toast({
        title: "Missing information",
        description: "Please fill in all fields",
        variant: "destructive",
      });
      return;
    }

    if (userCredits < creditsCost) {
      toast({
        title: "Insufficient credits",
        description: `You need ${creditsCost} credits but only have ${userCredits}`,
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        toast({
          title: "Authentication required",
          description: "Please log in to book meetings",
          variant: "destructive",
        });
        return;
      }

      // Generate Jitsi Meet room URL
      const roomId = `skillswap-${skill.id}-${Date.now()}`;
      const meetingUrl = `https://meet.jit.si/${roomId}`;

      // Create meeting
      const { error: meetingError } = await supabase
        .from('meetings')
        .insert([
          {
            teacher_id: skill.user_id,
            learner_id: user.id,
            skill_id: skill.id,
            meeting_url: meetingUrl,
            scheduled_at: scheduledAt,
            duration_minutes: parseInt(duration),
            credits_cost: creditsCost,
          }
        ]);

      if (meetingError) throw meetingError;

      // Deduct credits from learner
      const { error: creditsError } = await supabase
        .from('profiles')
        .update({ credits: userCredits - creditsCost })
        .eq('user_id', user.id);

      if (creditsError) throw creditsError;

      toast({
        title: "Meeting booked!",
        description: `Your learning session with ${skill.profiles?.full_name} has been scheduled.`,
      });

      onOpenChange(false);
      onMeetingBooked();
    } catch (error: any) {
      toast({
        title: "Error booking meeting",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Book Learning Session</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="bg-muted p-4 rounded-lg">
            <h4 className="font-semibold">{skill.skill_name}</h4>
            <p className="text-sm text-muted-foreground">
              with {skill.profiles?.full_name}
            </p>
          </div>

          <div className="flex items-center justify-between p-3 bg-primary/10 rounded-lg">
            <div className="flex items-center gap-2">
              <Coins className="h-4 w-4 text-primary" />
              <span className="text-sm">Your Credits</span>
            </div>
            <span className="font-semibold">{userCredits}</span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="scheduledAt">Date & Time</Label>
              <Input
                id="scheduledAt"
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                min={new Date().toISOString().slice(0, 16)}
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="duration">Duration</Label>
              <Select value={duration} onValueChange={setDuration}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="30">30 minutes (30 credits)</SelectItem>
                  <SelectItem value="60">1 hour (60 credits)</SelectItem>
                  <SelectItem value="90">1.5 hours (90 credits)</SelectItem>
                  <SelectItem value="120">2 hours (120 credits)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between p-3 bg-secondary/50 rounded-lg">
              <span className="text-sm">Credits Cost:</span>
              <span className="font-semibold text-primary">{creditsCost} credits</span>
            </div>

            <div className="flex justify-end space-x-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={loading || userCredits < creditsCost}
              >
                {loading ? "Booking..." : "Book Session"}
              </Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default BookMeetingDialog;