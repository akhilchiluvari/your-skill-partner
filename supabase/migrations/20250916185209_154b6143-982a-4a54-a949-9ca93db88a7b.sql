-- Add credits column to profiles table
ALTER TABLE public.profiles ADD COLUMN credits INTEGER NOT NULL DEFAULT 0;

-- Create meetings table for teaching/learning sessions
CREATE TABLE public.meetings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  teacher_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  learner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  skill_id UUID NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
  meeting_url TEXT,
  scheduled_at TIMESTAMP WITH TIME ZONE NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 60,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'in_progress', 'completed', 'cancelled')),
  credits_cost INTEGER NOT NULL DEFAULT 60,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create credit transactions table for tracking credit history
CREATE TABLE public.credit_transactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  meeting_id UUID REFERENCES public.meetings(id) ON DELETE SET NULL,
  amount INTEGER NOT NULL, -- positive for earning, negative for spending
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('earned', 'spent', 'bonus')),
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on new tables
ALTER TABLE public.meetings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_transactions ENABLE ROW LEVEL SECURITY;

-- RLS policies for meetings
CREATE POLICY "Users can view meetings they're involved in" 
ON public.meetings 
FOR SELECT 
USING (auth.uid() = teacher_id OR auth.uid() = learner_id);

CREATE POLICY "Learners can create meetings" 
ON public.meetings 
FOR INSERT 
WITH CHECK (auth.uid() = learner_id);

CREATE POLICY "Users can update meetings they're involved in" 
ON public.meetings 
FOR UPDATE 
USING (auth.uid() = teacher_id OR auth.uid() = learner_id);

-- RLS policies for credit transactions
CREATE POLICY "Users can view their own credit transactions" 
ON public.credit_transactions 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "System can create credit transactions" 
ON public.credit_transactions 
FOR INSERT 
WITH CHECK (true);

-- Add triggers for timestamp updates
CREATE TRIGGER update_meetings_updated_at
  BEFORE UPDATE ON public.meetings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Function to update user credits after meeting completion
CREATE OR REPLACE FUNCTION public.handle_meeting_completion()
RETURNS TRIGGER AS $$
BEGIN
  -- If meeting status changed to 'completed'
  IF OLD.status != 'completed' AND NEW.status = 'completed' THEN
    -- Add credits to teacher (1 credit per minute)
    UPDATE public.profiles 
    SET credits = credits + NEW.duration_minutes 
    WHERE user_id = NEW.teacher_id;
    
    -- Record credit transaction for teacher
    INSERT INTO public.credit_transactions (user_id, meeting_id, amount, transaction_type, description)
    VALUES (NEW.teacher_id, NEW.id, NEW.duration_minutes, 'earned', 'Credits earned from teaching: ' || NEW.duration_minutes || ' minutes');
    
    -- Record credit transaction for learner (spending)
    INSERT INTO public.credit_transactions (user_id, meeting_id, amount, transaction_type, description)
    VALUES (NEW.learner_id, NEW.id, -NEW.credits_cost, 'spent', 'Credits spent on learning session');
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Trigger for meeting completion
CREATE TRIGGER on_meeting_completion
  AFTER UPDATE ON public.meetings
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_meeting_completion();