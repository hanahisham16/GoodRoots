
import { useEffect } from "react";
import { supabase } from "../lib/supabase";

export default function SupabaseTest() {
  useEffect(() => {
    async function testConnection() {
      const { data, error } = await supabase
        .from("donations")
        .select("id")
        .limit(1);

      if (error) {
        console.error("Supabase connection failed:", error.message);
        return;
      }

      console.log("Supabase connection successful!");
      console.log("Returned data:", data);
    }

    testConnection();
  }, []);

  return null;
}
