-- Add foreign key constraint between skills and profiles
ALTER TABLE public.skills 
ADD CONSTRAINT skills_user_id_fkey 
FOREIGN KEY (user_id) REFERENCES public.profiles(user_id) ON DELETE CASCADE;

-- Add foreign key constraints for meetings table
ALTER TABLE public.meetings
ADD CONSTRAINT meetings_teacher_profile_fkey 
FOREIGN KEY (teacher_id) REFERENCES public.profiles(user_id) ON DELETE CASCADE;

ALTER TABLE public.meetings
ADD CONSTRAINT meetings_learner_profile_fkey 
FOREIGN KEY (learner_id) REFERENCES public.profiles(user_id) ON DELETE CASCADE;