import { useEffect, useState } from "react";
import AppNav from "@/components/AppNav";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CheckCircle, AlertTriangle, Clock } from "lucide-react";
import { format } from "date-fns";

interface Analysis {
  id: string;
  filename: string;
  is_deepfake: boolean | null;
  confidence: number | null;
  created_at: string;
  result_details: any;
}

export default function AnalysisHistory() {
  const [analyses, setAnalyses] = useState<Analysis[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      const { data } = await supabase
        .from("video_analyses")
        .select("id, filename, is_deepfake, confidence, created_at, result_details")
        .order("created_at", { ascending: false });
      if (data) setAnalyses(data);
      setLoading(false);
    };
    fetch();
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <AppNav />
      <main className="mx-auto max-w-7xl px-6 py-10">
        <h1 className="font-heading text-3xl font-bold tracking-tight mb-8">
          Analysis <span className="text-gradient">History</span>
        </h1>

        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">Past Video Analyses</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-muted-foreground text-sm">Loading…</p>
            ) : analyses.length === 0 ? (
              <p className="text-muted-foreground text-sm">No analyses yet. Upload a video to get started.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Filename</TableHead>
                    <TableHead>Result</TableHead>
                    <TableHead>Confidence</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {analyses.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell className="font-medium max-w-[200px] truncate">{a.filename}</TableCell>
                      <TableCell>
                        {a.is_deepfake === null ? (
                          <Badge variant="secondary" className="gap-1"><Clock className="h-3 w-3" />Pending</Badge>
                        ) : a.is_deepfake ? (
                          <Badge variant="destructive" className="gap-1"><AlertTriangle className="h-3 w-3" />Deepfake</Badge>
                        ) : (
                          <Badge className="gap-1 bg-success text-success-foreground"><CheckCircle className="h-3 w-3" />Authentic</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {a.confidence != null ? `${(a.confidence * 100).toFixed(1)}%` : "—"}
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {format(new Date(a.created_at), "MMM d, yyyy HH:mm")}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
