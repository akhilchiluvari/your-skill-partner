import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { ArrowLeft, Users, Clock } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

interface Meeting {
  id: string;
  meeting_url: string;
  scheduled_at: string;
  duration_minutes: number;
  status: string;
  skills: {
    skill_name: string;
  };
  teacher_profile: {
    full_name: string;
  };
  learner_profile: {
    full_name: string;
  };
}

const MeetingRoom = () => {
  const { meetingId } = useParams<{ meetingId: string }>();
  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [loading, setLoading] = useState(true);
  const [isTeacher, setIsTeacher] = useState(false);
  const jitsiRef = useRef<any>(null);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (meetingId) {
      fetchMeeting();
    }
  }, [meetingId]);

  const fetchMeeting = async () => {
    if (!meetingId) return;
    
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Get meeting data
      const { data: meetingData, error: meetingError } = await supabase
        .from('meetings')
        .select('*')
        .eq('id', meetingId)
        .single();

      if (meetingError) throw meetingError;

      // Get skill data
      const { data: skillData } = await supabase
        .from('skills')
        .select('skill_name')
        .eq('id', meetingData.skill_id)
        .single();

      // Get teacher profile
      const { data: teacherProfile } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('user_id', meetingData.teacher_id)
        .single();

      // Get learner profile  
      const { data: learnerProfile } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('user_id', meetingData.learner_id)
        .single();

      const meeting = {
        ...meetingData,
        skills: skillData || { skill_name: 'Unknown Skill' },
        teacher_profile: teacherProfile || { full_name: 'Unknown Teacher' },
        learner_profile: learnerProfile || { full_name: 'Unknown Learner' }
      };

      setMeeting(meeting);
      setIsTeacher(meetingData.teacher_id === user.id);
      
      // Initialize Jitsi Meet
      if (meetingData.meeting_url) {
        initializeJitsi(meetingData.meeting_url, meeting.skills.skill_name, user);
      }
    } catch (error: any) {
      toast({
        title: "Error loading meeting",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const initializeJitsi = (meetingUrl: string, skillName: string, user: any) => {
    // Extract room name from Jitsi URL
    const roomName = meetingUrl.split('/').pop();
    
    // Load Jitsi Meet External API
    const script = document.createElement('script');
    script.src = 'https://meet.jit.si/external_api.js';
    script.onload = () => {
      const api = new (window as any).JitsiMeetExternalAPI('meet.jit.si', {
        roomName: roomName,
        width: '100%',
        height: '600px',
        parentNode: document.querySelector('#jitsi-container'),
        userInfo: {
          displayName: user.user_metadata?.full_name || user.email,
        },
        configOverwrite: {
          startWithAudioMuted: false,
          startWithVideoMuted: false,
          enableWelcomePage: false,
          prejoinPageEnabled: false,
        },
        interfaceConfigOverwrite: {
          TOOLBAR_BUTTONS: [
            'microphone', 'camera', 'fullscreen',
            'fodeviceselection', 'hangup', 'profile',
            'chat', 'recording', 'livestreaming', 'etherpad',
            'sharedvideo', 'settings', 'raisehand',
            'videoquality', 'filmstrip', 'invite',
            'feedback', 'stats', 'shortcuts',
          ],
          SETTINGS_SECTIONS: ['devices', 'language', 'moderator', 'profile', 'calendar'],
          SHOW_JITSI_WATERMARK: false,
          SHOW_WATERMARK_FOR_GUESTS: false,
        },
      });

      jitsiRef.current = api;

      api.addEventListener('videoConferenceLeft', () => {
        handleMeetingEnd();
      });
    };
    document.head.appendChild(script);
  };

  const handleMeetingEnd = async () => {
    if (isTeacher && meeting) {
      // Mark meeting as completed and trigger credit transfer
      try {
        await supabase
          .from('meetings')
          .update({ status: 'completed' })
          .eq('id', meeting.id);

        toast({
          title: "Meeting completed!",
          description: `You earned ${meeting.duration_minutes} credits for teaching.`,
        });
      } catch (error: any) {
        console.error('Error updating meeting status:', error);
      }
    }
    
    navigate('/dashboard');
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading meeting room...</p>
        </div>
      </div>
    );
  }

  if (!meeting) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="w-96">
          <CardContent className="p-6 text-center">
            <h3 className="text-lg font-semibold mb-2">Meeting not found</h3>
            <p className="text-muted-foreground mb-4">
              The meeting you're looking for doesn't exist or you don't have access to it.
            </p>
            <Button onClick={() => navigate('/dashboard')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-6">
        <div className="mb-6">
          <Button 
            variant="ghost" 
            onClick={() => navigate('/dashboard')}
            className="mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
          
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                {meeting.skills.skill_name} Learning Session
              </CardTitle>
              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  {formatDateTime(meeting.scheduled_at)}
                </div>
                <span>Duration: {meeting.duration_minutes} minutes</span>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex justify-between items-center mb-4">
                <div>
                  <p><strong>Teacher:</strong> {meeting.teacher_profile.full_name}</p>
                  <p><strong>Learner:</strong> {meeting.learner_profile.full_name}</p>
                </div>
                {isTeacher && (
                  <Button onClick={handleMeetingEnd} variant="outline">
                    End & Complete Session
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="h-[600px]">
          <CardContent className="p-0 h-full">
            <div id="jitsi-container" className="w-full h-full rounded-b-lg overflow-hidden" />
          </CardContent>
        </Card>
        
        <div className="mt-4 text-center text-sm text-muted-foreground">
          {isTeacher ? (
            <p>💡 Complete the session to earn {meeting.duration_minutes} credits!</p>
          ) : (
            <p>🎓 Enjoy your learning session!</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default MeetingRoom;