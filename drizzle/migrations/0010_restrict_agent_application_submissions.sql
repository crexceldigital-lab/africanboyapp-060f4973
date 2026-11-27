DROP POLICY IF EXISTS "Anyone can submit an application" ON public.agent_applications;
CREATE POLICY "Anyone can submit an application"
ON public.agent_applications FOR INSERT TO anon, authenticated
WITH CHECK (
  status = 'Submitted'
  AND (user_id IS NULL OR user_id = (select auth.uid()))
  AND reviewed_by IS NULL
  AND reviewed_at IS NULL
  AND internal_notes IS NULL
  AND admin_feedback_to_applicant IS NULL
  AND terms_accepted = true
  AND privacy_accepted = true
  AND coalesce(is_legacy_application, false) = false
  AND length(full_name) BETWEEN 1 AND 200
  AND length(email) BETWEEN 3 AND 320
);