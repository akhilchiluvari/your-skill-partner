import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface AddSkillDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSkillAdded: () => void;
}

const AddSkillDialog = ({ open, onOpenChange, onSkillAdded }: AddSkillDialogProps) => {
  const [skillName, setSkillName] = useState("");
  const [skillType, setSkillType] = useState<'learn' | 'teach' | ''>("");
  const [availability, setAvailability] = useState("");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!skillName || !skillType || !availability) {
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
          description: "Please log in to add skills",
          variant: "destructive",
        });
        return;
      }

      const { error } = await supabase
        .from('skills')
        .insert([
          {
            skill_name: skillName,
            skill_type: skillType,
            availability: availability,
            user_id: user.id,
          }
        ]);

      if (error) throw error;

      toast({
        title: "Skill added!",
        description: `Your ${skillType === 'learn' ? 'learning request' : 'teaching offer'} has been posted.`,
      });

      // Reset form
      setSkillName("");
      setSkillType("");
      setAvailability("");
      onOpenChange(false);
      onSkillAdded();
    } catch (error: any) {
      toast({
        title: "Error adding skill",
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
          <DialogTitle>Add New Skill</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="skillName">Skill Name</Label>
            <Input
              id="skillName"
              placeholder="e.g. JavaScript, Guitar, Photography"
              value={skillName}
              onChange={(e) => setSkillName(e.target.value)}
              required
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="skillType">I want to...</Label>
            <Select value={skillType} onValueChange={(value: 'learn' | 'teach') => setSkillType(value)}>
              <SelectTrigger>
                <SelectValue placeholder="Select an option" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="learn">Learn this skill</SelectItem>
                <SelectItem value="teach">Teach this skill</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="availability">Availability / Duration</Label>
            <Textarea
              id="availability"
              placeholder="e.g. Weekends, 2 hours per week, or Flexible schedule"
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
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
            <Button type="submit" disabled={loading}>
              {loading ? "Adding..." : "Add Skill"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AddSkillDialog;