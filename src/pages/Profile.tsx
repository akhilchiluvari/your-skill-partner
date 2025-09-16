import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Calendar, Edit, Trash2, BookOpen, Lightbulb } from "lucide-react";
import Navigation from "@/components/Navigation";
import AddSkillDialog from "@/components/AddSkillDialog";

interface Skill {
  id: string;
  skill_name: string;
  skill_type: 'learn' | 'teach';
  availability: string;
  created_at: string;
}

const Profile = () => {
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [userInfo, setUserInfo] = useState<any>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchUserSkills();
    fetchUserInfo();
  }, []);

  const fetchUserInfo = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      setUserInfo(user);
    } catch (error: any) {
      console.error('Error fetching user info:', error.message);
    }
  };

  const fetchUserSkills = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) return;

      const { data, error } = await supabase
        .from('skills')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setSkills(data || []);
    } catch (error: any) {
      toast({
        title: "Error loading your skills",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSkill = async (skillId: string) => {
    try {
      const { error } = await supabase
        .from('skills')
        .delete()
        .eq('id', skillId);

      if (error) throw error;

      toast({
        title: "Skill deleted",
        description: "Your skill has been removed successfully.",
      });

      fetchUserSkills();
    } catch (error: any) {
      toast({
        title: "Error deleting skill",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Loading your profile...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold">My Profile</h1>
            <p className="text-muted-foreground">
              Welcome back, {userInfo?.user_metadata?.full_name || userInfo?.email}
            </p>
          </div>
          <Button onClick={() => setShowAddDialog(true)} className="shadow-primary">
            <Plus className="h-4 w-4 mr-2" />
            Add Skill
          </Button>
        </div>

        {skills.length === 0 ? (
          <Card className="shadow-card">
            <CardContent className="p-12 text-center">
              <div className="flex justify-center mb-4">
                <BookOpen className="h-16 w-16 text-muted-foreground" />
              </div>
              <h3 className="text-xl font-semibold mb-2">No skills posted yet</h3>
              <p className="text-muted-foreground mb-6">
                Start by adding skills you want to learn or teach!
              </p>
              <Button onClick={() => setShowAddDialog(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Your First Skill
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6">
            {skills.map((skill) => (
              <Card key={skill.id} className="shadow-card hover:shadow-primary transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-3">
                      {skill.skill_type === 'learn' ? (
                        <BookOpen className="h-6 w-6 text-primary" />
                      ) : (
                        <Lightbulb className="h-6 w-6 text-primary" />
                      )}
                      <div>
                        <CardTitle className="text-xl">{skill.skill_name}</CardTitle>
                        <Badge variant={skill.skill_type === 'learn' ? 'outline' : 'default'} className="mt-1">
                          {skill.skill_type === 'learn' ? 'Want to Learn' : 'Teaching'}
                        </Badge>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="ghost" size="sm">
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => handleDeleteSkill(skill.id)}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-3">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground mb-1">Availability:</p>
                      <p className="text-sm">{skill.availability}</p>
                    </div>
                    <div className="flex items-center text-xs text-muted-foreground">
                      <Calendar className="h-4 w-4 mr-1" />
                      Posted {formatDate(skill.created_at)}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <AddSkillDialog 
        open={showAddDialog} 
        onOpenChange={setShowAddDialog}
        onSkillAdded={fetchUserSkills}
      />
    </div>
  );
};

export default Profile;