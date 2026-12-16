import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import AppNav from "@/components/AppNav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { Upload, Shield, CheckCircle, AlertTriangle, BarChart3 } from "lucide-react";

export default function Dashboard() {
  const { profile, isAdmin } = useAuth();
  const [stats, setStats] = useState({ total: 0, fake: 0, real: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);

        const [totalRes, fakeRes, realRes] = await Promise.all([
          supabase
            .from("video_analyses")
            .select("*", { count: "exact", head: true }),

          supabase
            .from("video_analyses")
            .select("*", { count: "exact", head: true })
            .eq("is_deepfake", true),

          supabase
            .from("video_analyses")
            .select("*", { count: "exact", head: true })
            .eq("is_deepfake", false),
        ]);

        setStats({
          total: totalRes.count ?? 0,
          fake: fakeRes.count ?? 0,
          real: realRes.count ?? 0,
        });
      } catch (err) {
        console.error("Error fetching stats:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <AppNav />

      <main className="mx-auto max-w-7xl px-6 py-10">
        <div className="mb-8">
          <h1 className="font-heading text-3xl font-bold tracking-tight">
            Welcome back,{" "}
            <span className="text-gradient">
              {profile?.username ?? "User"}
            </span>
          </h1>

          <p className="mt-1 text-muted-foreground">
            {isAdmin
              ? "Administrator Dashboard"
              : "DeepFake Detection Dashboard"}
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3 mb-8">
          <Card className="shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total Analyses
              </CardTitle>
              <BarChart3 className="h-5 w-5 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-heading">
                {loading ? "..." : stats.total}
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Authentic Videos
              </CardTitle>
              <CheckCircle className="h-5 w-5 text-success" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-heading text-success">
                {loading ? "..." : stats.real}
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Deepfakes Detected
              </CardTitle>
              <AlertTriangle className="h-5 w-5 text-danger" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-heading text-danger">
                {loading ? "..." : stats.fake}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card className="shadow-sm">
            <CardContent className="flex flex-col items-center gap-4 py-10">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl gradient-primary shadow-glow">
                <Upload className="h-8 w-8 text-primary-foreground" />
              </div>

              <h3 className="font-heading text-lg font-semibold">
                Analyze a Video
              </h3>

              <p className="text-center text-sm text-muted-foreground max-w-xs">
                Upload an MP4 video to scan for deepfake manipulation using our AI detection model
              </p>

              <Link to="/upload">
                <Button className="gap-2">
                  <Upload className="h-4 w-4" />
                  Upload Video
                </Button>
              </Link>
            </CardContent>
          </Card>

          {isAdmin && (
            <Card className="shadow-sm">
              <CardContent className="flex flex-col items-center gap-4 py-10">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl gradient-dark">
                  <Shield className="h-8 w-8 text-primary-foreground" />
                </div>

                <h3 className="font-heading text-lg font-semibold">
                  Audit Dashboard
                </h3>

                <p className="text-center text-sm text-muted-foreground max-w-xs">
                  Review login history, monitor security events and track user activity
                </p>

                <Link to="/admin/audit">
                  <Button variant="outline" className="gap-2">
                    <Shield className="h-4 w-4" />
                    View Audit Log
                  </Button>
                </Link>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}