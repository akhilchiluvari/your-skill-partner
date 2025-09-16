import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Calendar, Clock, Users, Video, MapPin } from "lucide-react";
import Navigation from "@/components/Navigation";
import { useNavigate } from "react-router-dom";

interface Meeting {
  id: string;
  meeting_url: string;
  scheduled_at: string;
  duration_minutes: number;
  status: string;
  credits_cost: number;
  skill_name: string;
  other_user_name: string;
  is_teacher: boolean;
}

const Meetings = () => {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    fetchMeetings();
  }, []);

  const fetchMeetings = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Get meetings where user is either teacher or learner
      const { data: meetingsData, error } = await supabase
        .from('meetings')
        .select('*')
        .or(`teacher_id.eq.${user.id},learner_id.eq.${user.id}`)
        .order('scheduled_at', { ascending: true });

      if (error) throw error;

      // Fetch additional data for each meeting
      const meetingsWithDetails = await Promise.all(
        (meetingsData || []).map(async (meeting) => {
          // Get skill name
          const { data: skillData } = await supabase
            .from('skills')
            .select('skill_name')
            .eq('id', meeting.skill_id)
            .single();

          // Determine if user is teacher and get other user's name
          const isTeacher = meeting.teacher_id === user.id;
          const otherUserId = isTeacher ? meeting.learner_id : meeting.teacher_id;
          
          const { data: otherUserProfile } = await supabase
            .from('profiles')
            .select('full_name')
            .eq('user_id', otherUserId)
            .single();

          return {
            ...meeting,
            skill_name: skillData?.skill_name || 'Unknown Skill',
            other_user_name: otherUserProfile?.full_name || 'Unknown User',
            is_teacher: isTeacher
          };
        })
      );

      setMeetings(meetingsWithDetails);
    } catch (error: any) {
      toast({
        title: "Error loading meetings",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const joinMeeting = (meetingId: string) => {
    navigate(`/meeting/${meetingId}`);
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled': return 'bg-blue-100 text-blue-800';
      case 'in_progress': return 'bg-green-100 text-green-800';
      case 'completed': return 'bg-gray-100 text-gray-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const upcomingMeetings = meetings.filter(m => 
    m.status === 'scheduled' && new Date(m.scheduled_at) > new Date()
  );
  const pastMeetings = meetings.filter(m => 
    m.status === 'completed' || new Date(m.scheduled_at) < new Date()
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Loading meetings...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">My Meetings</h1>
          <p className="text-muted-foreground">Manage your learning and teaching sessions</p>
        </div>

        <div className="space-y-8">
          {/* Upcoming Meetings */}
          <div>
            <div className="flex items-center mb-6">
              <Calendar className="h-6 w-6 text-primary mr-2" />
              <h2 className="text-2xl font-semibold">Upcoming Meetings</h2>
              <Badge variant="secondary" className="ml-2">
                {upcomingMeetings.length}
              </Badge>
            </div>
            
            <div className="grid gap-6">
              {upcomingMeetings.length === 0 ? (
                <Card className="shadow-card">
                  <CardContent className="p-6 text-center">
                    <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No upcoming meetings</p>
                    <p className="text-sm text-muted-foreground">Book a session from the Dashboard!</p>
                  </CardContent>
                </Card>
              ) : (
                upcomingMeetings.map((meeting) => (
                  <Card key={meeting.id} className="shadow-card hover:shadow-primary transition-shadow">
                    <CardHeader className="pb-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-xl">{meeting.skill_name}</CardTitle>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge className={getStatusColor(meeting.status)}>
                              {meeting.status}
                            </Badge>
                            <Badge variant="outline">
                              {meeting.is_teacher ? 'Teaching' : 'Learning'}
                            </Badge>
                          </div>
                        </div>
                        <Button 
                          onClick={() => joinMeeting(meeting.id)}
                          className="shadow-primary"
                        >
                          <Video className="h-4 w-4 mr-2" />
                          Join Meeting
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Users className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm">
                            {meeting.is_teacher ? 'Student: ' : 'Teacher: '}
                            {meeting.other_user_name}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm">{formatDateTime(meeting.scheduled_at)}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm">{meeting.duration_minutes} minutes</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </div>

          {/* Past Meetings */}
          <div>
            <div className="flex items-center mb-6">
              <Clock className="h-6 w-6 text-muted-foreground mr-2" />
              <h2 className="text-2xl font-semibold text-muted-foreground">Past Meetings</h2>
              <Badge variant="outline" className="ml-2">
                {pastMeetings.length}
              </Badge>
            </div>
            
            <div className="grid gap-4">
              {pastMeetings.length === 0 ? (
                <Card className="shadow-card">
                  <CardContent className="p-6 text-center">
                    <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No past meetings</p>
                  </CardContent>
                </Card>
              ) : (
                pastMeetings.slice(0, 5).map((meeting) => (
                  <Card key={meeting.id} className="shadow-card opacity-75">
                    <CardContent className="p-4">
                      <div className="flex justify-between items-center">
                        <div>
                          <h4 className="font-medium">{meeting.skill_name}</h4>
                          <p className="text-sm text-muted-foreground">
                            {meeting.is_teacher ? 'Taught to' : 'Learned from'} {meeting.other_user_name}
                          </p>
                        </div>
                        <div className="text-right">
                          <Badge className={getStatusColor(meeting.status)}>
                            {meeting.status}
                          </Badge>
                          <p className="text-xs text-muted-foreground mt-1">
                            {formatDateTime(meeting.scheduled_at)}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Meetings;