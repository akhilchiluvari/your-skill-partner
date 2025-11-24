import { useState, useEffect } from "react";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import BookMeetingDialog from "./BookMeetingDialog";

interface Notification {
  id: string;
  title: string;
  message: string;
  meeting_data: any;
  read: boolean;
  created_at: string;
  sender_profile?: {
    full_name: string;
  };
}

const NotificationBell = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showBookDialog, setShowBookDialog] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState<Notification | null>(null);
  const [userCredits, setUserCredits] = useState(0);
  const { toast } = useToast();

  useEffect(() => {
    fetchNotifications();
    fetchUserCredits();

    // Set up real-time notifications
    const channel = supabase
      .channel('notifications-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
        },
        () => {
          fetchNotifications();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchNotifications = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: notificationsData, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('recipient_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Fetch sender profiles for each notification
      const notificationsWithProfiles = await Promise.all(
        (notificationsData || []).map(async (notification) => {
          const { data: profile } = await supabase
            .from('profiles')
            .select('full_name')
            .eq('user_id', notification.sender_id)
            .single();

          return {
            ...notification,
            sender_profile: profile || { full_name: 'Unknown User' }
          };
        })
      );

      setNotifications(notificationsWithProfiles);
      setUnreadCount(notificationsWithProfiles.filter(n => !n.read).length);
    } catch (error: any) {
      console.error('Error fetching notifications:', error);
    }
  };

  const fetchUserCredits = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('profiles')
        .select('credits')
        .eq('user_id', user.id)
        .single();

      if (error) throw error;
      setUserCredits(data?.credits || 0);
    } catch (error: any) {
      console.error('Error fetching user credits:', error);
    }
  };

  const markAsRead = async (notificationId: string) => {
    try {
      await supabase
        .from('notifications')
        .update({ read: true })
        .eq('id', notificationId);

      setNotifications(prev => 
        prev.map(n => n.id === notificationId ? { ...n, read: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error: any) {
      console.error('Error marking notification as read:', error);
    }
  };

  const handleAcceptMeeting = (notification: Notification) => {
    setSelectedNotification(notification);
    setShowBookDialog(true);
    markAsRead(notification.id);
  };

  const handleRejectMeeting = async (notificationId: string) => {
    try {
      await supabase
        .from('notifications')
        .delete()
        .eq('id', notificationId);

      setNotifications(prev => prev.filter(n => n.id !== notificationId));
      toast({
        title: "Meeting declined",
        description: "The meeting request has been declined.",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to decline meeting request",
        variant: "destructive",
      });
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  return (
    <>
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="ghost" size="icon" className="relative">
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <Badge 
                variant="destructive" 
                className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs"
              >
                {unreadCount}
              </Badge>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-80" align="end">
          <div className="space-y-2">
            <h4 className="font-semibold">Notifications</h4>
            {notifications.length === 0 ? (
              <p className="text-sm text-muted-foreground">No notifications</p>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {notifications.map((notification) => (
                  <Card key={notification.id} className={!notification.read ? "ring-2 ring-primary/20" : ""}>
                    <CardContent className="p-3">
                      <div className="space-y-2">
                        <div className="flex justify-between items-start">
                          <h5 className="font-medium text-sm">{notification.title}</h5>
                          {!notification.read && (
                            <Badge variant="secondary" className="text-xs">New</Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">{notification.message}</p>
                        <p className="text-xs text-muted-foreground">
                          From: {notification.sender_profile?.full_name} • {formatDate(notification.created_at)}
                        </p>
                        
                        {notification.meeting_data && (
                          <div className="flex gap-2 mt-2">
                            <Button 
                              size="sm" 
                              onClick={() => handleAcceptMeeting(notification)}
                              className="text-xs"
                            >
                              Accept & Book
                            </Button>
                            <Button 
                              size="sm" 
                              variant="outline" 
                              onClick={() => handleRejectMeeting(notification.id)}
                              className="text-xs"
                            >
                              Decline
                            </Button>
                          </div>
                        )}
                        
                        {!notification.read && !notification.meeting_data && (
                          <Button 
                            size="sm" 
                            variant="ghost" 
                            onClick={() => markAsRead(notification.id)}
                            className="text-xs"
                          >
                            Mark as read
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </PopoverContent>
      </Popover>

      {selectedNotification && selectedNotification.meeting_data && (
        <BookMeetingDialog
          open={showBookDialog}
          onOpenChange={setShowBookDialog}
          onMeetingBooked={() => {
            fetchUserCredits();
            setShowBookDialog(false);
            setSelectedNotification(null);
          }}
          skill={selectedNotification.meeting_data}
          userCredits={userCredits}
        />
      )}
    </>
  );
};

export default NotificationBell;