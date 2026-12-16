
-- Drop the overly permissive policy
DROP POLICY "Service can insert audit" ON public.login_audit;

-- Create a more restrictive insert policy - only service role should insert via edge function
-- We'll use a security definer function instead
CREATE OR REPLACE FUNCTION public.log_login_attempt(
  _username TEXT,
  _user_id UUID DEFAULT NULL,
  _ip_address TEXT DEFAULT NULL,
  _user_agent TEXT DEFAULT NULL,
  _success BOOLEAN DEFAULT false
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.login_audit (user_id, username, ip_address, user_agent, success)
  VALUES (_user_id, _username, _ip_address, _user_agent, _success);
END;
$$;
