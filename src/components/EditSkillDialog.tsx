import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface Skill {
  id: string;
  skill_name: string;
  skill_type: 'learn' | 'teach';
  availability: string;
}

interface EditSkillDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSkillUpdated: () => void;
  skill: Skill | null;
}

const EditSkillDialog = ({ open, onOpenChange, onSkillUpdated, skill }: EditSkillDialogProps) => {
  const [skillName, setSkillName] = useState("");
  const [skillType, setSkillType] = useState<"learn" | "teach">("learn");
  const [availability, setAvailability] = useState("");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (skill) {
      setSkillName(skill.skill_name);
      setSkillType(skill.skill_type);
      setAvailability(skill.availability);
    }
  }, [skill]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!skill) return;
    
    setLoading(true);

    try {
      const { error } = await supabase
        .from('skills')
        .update({
          skill_name: skillName,
          skill_type: skillType,
          availability,
        })
        .eq('id', skill.id);

      if (error) throw error;

      toast({
        title: "Skill updated!",
        description: "Your skill has been updated successfully.",
      });

      onOpenChange(false);
      onSkillUpdated();
    } catch (error: any) {
      toast({
        title: "Error updating skill",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Skill</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="skillName">Skill Name</Label>
            <Input
              id="skillName"
              placeholder="e.g., Web Development, Spanish, Piano"
              value={skillName}
              onChange={(e) => setSkillName(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="skillType">I want to...</Label>
            <Select value={skillType} onValueChange={(value: "learn" | "teach") => setSkillType(value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="learn">Learn this skill</SelectItem>
                <SelectItem value="teach">Teach this skill</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="availability">Availability</Label>
            <Input
              id="availability"
              placeholder="e.g., Weekends, Evenings, Flexible"
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              required
            />
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Updating..." : "Update Skill"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default EditSkillDialog;
