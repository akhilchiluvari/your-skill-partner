import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Plus, BookOpen, Lightbulb, Calendar } from "lucide-react";
import Navigation from "@/components/Navigation";
import AddSkillDialog from "@/components/AddSkillDialog";

interface Skill {
  id: string;
  skill_name: string;
  skill_type: 'learn' | 'teach';
  availability: string;
  created_at: string;
  user_id: string;
  profiles: {
    full_name: string;
  };
}

const Dashboard = () => {
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchSkills();
  }, []);

  const fetchSkills = async () => {
    try {
      const { data, error } = await supabase
        .from('skills')
        .select(`
          *,
          profiles (
            full_name
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setSkills(data || []);
    } catch (error: any) {
      toast({
        title: "Error loading skills",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const learners = skills.filter(skill => skill.skill_type === 'learn');
  const tutors = skills.filter(skill => skill.skill_type === 'teach');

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
            <p className="mt-4 text-muted-foreground">Loading skills...</p>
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
            <h1 className="text-3xl font-bold">Dashboard</h1>
            <p className="text-muted-foreground">Discover skills and connect with learners</p>
          </div>
          <Button onClick={() => setShowAddDialog(true)} className="shadow-primary">
            <Plus className="h-4 w-4 mr-2" />
            Add Skill
          </Button>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Current Learners */}
          <div>
            <div className="flex items-center mb-6">
              <BookOpen className="h-6 w-6 text-primary mr-2" />
              <h2 className="text-2xl font-semibold">Current Learners</h2>
              <Badge variant="secondary" className="ml-2">
                {learners.length}
              </Badge>
            </div>
            
            <div className="space-y-4">
              {learners.length === 0 ? (
                <Card className="shadow-card">
                  <CardContent className="p-6 text-center">
                    <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No learners yet</p>
                    <p className="text-sm text-muted-foreground">Be the first to post what you want to learn!</p>
                  </CardContent>
                </Card>
              ) : (
                learners.map((skill) => (
                  <Card key={skill.id} className="shadow-card hover:shadow-primary transition-shadow">
                    <CardHeader className="pb-3">
                      <div className="flex justify-between items-start">
                        <CardTitle className="text-lg">{skill.skill_name}</CardTitle>
                        <Badge variant="outline">Learning</Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="space-y-2">
                        <p className="text-sm text-muted-foreground">
                          <strong>Learner:</strong> {skill.profiles?.full_name}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          <strong>Availability:</strong> {skill.availability}
                        </p>
                        <div className="flex items-center text-xs text-muted-foreground">
                          <Calendar className="h-4 w-4 mr-1" />
                          Posted {formatDate(skill.created_at)}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </div>

          {/* Current Tutors */}
          <div>
            <div className="flex items-center mb-6">
              <Lightbulb className="h-6 w-6 text-primary mr-2" />
              <h2 className="text-2xl font-semibold">Current Tutors</h2>
              <Badge variant="secondary" className="ml-2">
                {tutors.length}
              </Badge>
            </div>
            
            <div className="space-y-4">
              {tutors.length === 0 ? (
                <Card className="shadow-card">
                  <CardContent className="p-6 text-center">
                    <Lightbulb className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No tutors yet</p>
                    <p className="text-sm text-muted-foreground">Be the first to share your expertise!</p>
                  </CardContent>
                </Card>
              ) : (
                tutors.map((skill) => (
                  <Card key={skill.id} className="shadow-card hover:shadow-primary transition-shadow">
                    <CardHeader className="pb-3">
                      <div className="flex justify-between items-start">
                        <CardTitle className="text-lg">{skill.skill_name}</CardTitle>
                        <Badge>Teaching</Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="space-y-2">
                        <p className="text-sm text-muted-foreground">
                          <strong>Tutor:</strong> {skill.profiles?.full_name}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          <strong>Availability:</strong> {skill.availability}
                        </p>
                        <div className="flex items-center text-xs text-muted-foreground">
                          <Calendar className="h-4 w-4 mr-1" />
                          Posted {formatDate(skill.created_at)}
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

      <AddSkillDialog 
        open={showAddDialog} 
        onOpenChange={setShowAddDialog}
        onSkillAdded={fetchSkills}
      />
    </div>
  );
};

export default Dashboard;