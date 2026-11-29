import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCustomerAuth } from "@/lib/customer-auth";
export function useCustomerAddresses() {
  const { user } = useCustomerAuth();
  const userId = user?.id;
  return useQuery({
    queryKey: ["customer-addresses", userId],
    enabled: !!userId,
    queryFn: async ({ signal }) => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from("customer_addresses")
        .select("*")
        .eq("user_id", userId)
        .order("is_default", { ascending: false })
        .order("created_at")
        .limit(5)
        .abortSignal(signal);
      if (error) throw error;
      return data;
    },
    gcTime: 0,
  });
}
