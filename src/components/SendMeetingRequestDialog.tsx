import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Send } from "lucide-react";

interface SendMeetingRequestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  learnerSkill: {
    id: string;
    skill_name: string;
    user_id: string;
    profiles?: {
      full_name: string;
    };
  };
}

const SendMeetingRequestDialog = ({ open, onOpenChange, learnerSkill }: SendMeetingRequestDialogProps) => {
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!subject.trim() || !message.trim()) {
      toast({
        title: "Missing information",
        description: "Please fill in all fields",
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
          description: "Please log in to send meeting requests",
          variant: "destructive",
        });
        return;
      }

      // Get current user's profile for the skill data
      const { data: senderProfile } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('user_id', user.id)
        .single();

      // Create notification for meeting request
      const { error: notificationError } = await supabase
        .from('notifications')
        .insert([
          {
            recipient_id: learnerSkill.user_id,
            sender_id: user.id,
            type: 'meeting_request',
            title: subject,
            message: message,
            meeting_data: {
              id: learnerSkill.id,
              skill_name: learnerSkill.skill_name,
              user_id: user.id, // Teacher's ID for booking
              profiles: {
                full_name: senderProfile?.full_name || 'Unknown Teacher'
              }
            }
          }
        ]);

      if (notificationError) throw notificationError;

      toast({
        title: "Meeting request sent!",
        description: `Your teaching offer has been sent to ${learnerSkill.profiles?.full_name}.`,
      });

      onOpenChange(false);
      setSubject("");
      setMessage("");
    } catch (error: any) {
      toast({
        title: "Error sending request",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Send Teaching Offer</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="bg-muted p-4 rounded-lg">
            <h4 className="font-semibold">{learnerSkill.skill_name}</h4>
            <p className="text-sm text-muted-foreground">
              Learner: {learnerSkill.profiles?.full_name}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="subject">Subject</Label>
              <Input
                id="subject"
                placeholder="e.g., I can teach you JavaScript!"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="message">Message</Label>
              <Textarea
                id="message"
                placeholder="Introduce yourself and explain how you can help them learn this skill..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={4}
                required
              />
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
                disabled={loading}
              >
                <Send className="h-4 w-4 mr-2" />
                {loading ? "Sending..." : "Send Offer"}
              </Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SendMeetingRequestDialog;