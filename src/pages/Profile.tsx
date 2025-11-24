import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Calendar, Edit, Trash2, BookOpen, Lightbulb, Coins, TrendingUp, TrendingDown } from "lucide-react";
import Navigation from "@/components/Navigation";
import AddSkillDialog from "@/components/AddSkillDialog";
import EditSkillDialog from "@/components/EditSkillDialog";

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
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [selectedSkill, setSelectedSkill] = useState<Skill | null>(null);
  const [userInfo, setUserInfo] = useState<any>(null);
  const [userCredits, setUserCredits] = useState(0);
  const [creditTransactions, setCreditTransactions] = useState<any[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    fetchUserSkills();
    fetchUserInfo();
    fetchUserCredits();
    fetchCreditTransactions();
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
      setSkills(data as Skill[] || []);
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

  const fetchCreditTransactions = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('credit_transactions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;
      setCreditTransactions(data || []);
    } catch (error: any) {
      console.error('Error fetching credit transactions:', error);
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
            <div className="flex items-center gap-2 mt-2">
              <Coins className="h-4 w-4 text-primary" />
              <span className="text-lg font-semibold">{userCredits} credits</span>
              <Badge variant="outline">
                Earn credits by teaching!
              </Badge>
            </div>
          </div>
          <Button onClick={() => setShowAddDialog(true)} className="shadow-primary">
            <Plus className="h-4 w-4 mr-2" />
            Add Skill
          </Button>
        </div>

        {/* Credits & Transactions Section */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Coins className="h-5 w-5 text-primary" />
                Credit Balance
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-primary mb-2">{userCredits}</div>
              <p className="text-sm text-muted-foreground">
                Each credit = 1 minute of teaching
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Recent Transactions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {creditTransactions.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No transactions yet</p>
                ) : (
                  creditTransactions.slice(0, 5).map((transaction) => (
                    <div key={transaction.id} className="flex items-center justify-between py-1">
                      <div className="flex items-center gap-2">
                        {transaction.amount > 0 ? (
                          <TrendingUp className="h-4 w-4 text-green-500" />
                        ) : (
                          <TrendingDown className="h-4 w-4 text-red-500" />
                        )}
                        <span className="text-sm">{transaction.transaction_type}</span>
                      </div>
                      <span className={`text-sm font-medium ${
                        transaction.amount > 0 ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {transaction.amount > 0 ? '+' : ''}{transaction.amount}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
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
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => {
                          setSelectedSkill(skill);
                          setShowEditDialog(true);
                        }}
                      >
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

      <EditSkillDialog
        open={showEditDialog}
        onOpenChange={setShowEditDialog}
        onSkillUpdated={fetchUserSkills}
        skill={selectedSkill}
      />
    </div>
  );
};

export default Profile;