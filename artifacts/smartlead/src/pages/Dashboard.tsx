import { useState, useRef } from "react";
import { Link } from "wouter";
import { useGetAdminStats, useGetLeads, GetLeadsStatus } from "@workspace/api-client-react";
import { Layout } from "@/components/Layout";
import { Card, Badge, ScoreBadge, Input, Button, cn } from "@/components/ui";
import { Search, Filter, ArrowRight, Building2, TrendingUp, AlertTriangle, BarChart3, Upload, X, CheckCircle2, FileText, Download } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Cell, LineChart, Line } from 'recharts';

type ImportResult = { imported: number; skipped: number; total: number; skippedDetails: { row: number; reason: string }[] };

export default function Dashboard() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<GetLeadsStatus>("all");
  const [showUpload, setShowUpload] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: stats, isLoading: statsLoading, refetch: refetchStats } = useGetAdminStats();
  const { data: leads, isLoading: leadsLoading, refetch: refetchLeads } = useGetLeads({ 
    search: search.length > 2 ? search : undefined, 
    status: statusFilter,
    sortBy: "score",
    sortOrder: "desc"
  });

  async function handleFileUpload(file: File) {
    if (!file.name.endsWith(".csv")) {
      setImportError("Only CSV files are supported.");
      return;
    }
    setUploading(true);
    setImportResult(null);
    setImportError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/leads/import", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) { setImportError(data.error || "Upload failed."); return; }
      setImportResult(data);
      refetchLeads();
      refetchStats();
    } catch {
      setImportError("Network error. Please try again.");
    } finally {
      setUploading(false);
    }
  }

  function downloadTemplate() {
    const csv = "name,email,company,industry,source,phone\nJohn Smith,john@example.com,Acme Corp,Technology,Website,+1-555-0100\nJane Doe,jane@corp.io,CorpInc,Finance,LinkedIn,";
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "leads_template.csv"; a.click();
    URL.revokeObjectURL(url);
  }

  function closeUpload() {
    setShowUpload(false);
    setImportResult(null);
    setImportError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  const StatCard = ({ title, value, subtitle, icon: Icon, colorClass }: any) => (
    <Card className="flex items-center p-6 border-primary/10">
      <div className={cn("h-14 w-14 rounded-2xl flex items-center justify-center mr-5", colorClass)}>
        <Icon className="h-7 w-7" />
      </div>
      <div>
        <p className="text-sm font-medium text-muted-foreground">{title}</p>
        <h3 className="text-3xl font-display font-bold text-white mt-1">{value || 0}</h3>
        {subtitle && <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>}
      </div>
    </Card>
  );

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-white">Pipeline Overview</h1>
        <p className="text-muted-foreground mt-2">AI analysis of your current leads and interactions.</p>
      </div>

      {statsLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8 animate-pulse">
          {[1,2,3,4].map(i => <div key={i} className="h-28 bg-secondary rounded-2xl"></div>)}
        </div>
      ) : stats ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard 
            title="Total Leads" 
            value={stats.totalLeads} 
            icon={Building2} 
            colorClass="bg-primary/20 text-primary border border-primary/30" 
          />
          <StatCard 
            title="High Potential" 
            value={stats.highPotential} 
            subtitle="Score 80+"
            icon={TrendingUp} 
            colorClass="bg-success/20 text-success border border-success/30" 
          />
          <StatCard 
            title="Avg Sentiment" 
            value={stats.avgSentimentScore?.toFixed(2)} 
            subtitle="-1.0 to 1.0 range"
            icon={BarChart3Icon} 
            colorClass="bg-blue-500/20 text-blue-400 border border-blue-500/30" 
          />
          <StatCard 
            title="Spam / Low" 
            value={stats.spamLeads + stats.lowPotential} 
            icon={AlertTriangle} 
            colorClass="bg-destructive/20 text-destructive border border-destructive/30" 
          />
        </div>
      ) : null}

      {/* Charts Section */}
      {stats && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <Card className="h-80 flex flex-col">
            <h3 className="text-lg font-semibold mb-4 text-white">Score Distribution</h3>
            <div className="flex-1 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.scoreDistribution} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <XAxis dataKey="range" stroke="#666" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#666" fontSize={12} tickLine={false} axisLine={false} />
                  <RechartsTooltip 
                    cursor={{fill: 'rgba(255,255,255,0.05)'}}
                    contentStyle={{ backgroundColor: '#0a0f0d', borderColor: 'rgba(0,229,160,0.3)', borderRadius: '8px' }}
                  />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {stats.scoreDistribution.map((entry, index) => {
                      // Color mapping based on range strings (e.g., "80-100")
                      const max = parseInt(entry.range.split('-')[1] || "0");
                      const fill = max >= 80 ? 'hsl(142 71% 45%)' : max >= 60 ? 'hsl(162 100% 45%)' : max >= 40 ? 'hsl(38 92% 50%)' : 'hsl(0 84% 60%)';
                      return <Cell key={`cell-${index}`} fill={fill} />;
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="h-80 flex flex-col">
            <h3 className="text-lg font-semibold mb-4 text-white">Recent Activity</h3>
            <div className="flex-1 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={stats.recentActivity} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <XAxis dataKey="date" stroke="#666" fontSize={12} tickLine={false} axisLine={false} 
                    tickFormatter={(val) => new Date(val).toLocaleDateString(undefined, {weekday: 'short'})} 
                  />
                  <YAxis stroke="#666" fontSize={12} tickLine={false} axisLine={false} />
                  <RechartsTooltip 
                    contentStyle={{ backgroundColor: '#0a0f0d', borderColor: 'rgba(0,229,160,0.3)', borderRadius: '8px' }}
                    labelFormatter={(val) => new Date(val).toLocaleDateString()}
                  />
                  <Line type="monotone" dataKey="interactions" stroke="hsl(162 100% 45%)" strokeWidth={3} dot={{r:4, fill: 'hsl(162 100% 45%)'}} />
                  <Line type="monotone" dataKey="newLeads" stroke="hsl(210 100% 60%)" strokeWidth={3} dot={{r:4, fill: 'hsl(210 100% 60%)'}} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}

      {/* Upload Modal */}
      {showUpload && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-card border border-primary/20 rounded-2xl p-8 w-full max-w-lg shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-display font-bold text-white flex items-center gap-2">
                <Upload className="h-5 w-5 text-primary" /> Import Leads from CSV
              </h2>
              <button onClick={closeUpload} className="text-muted-foreground hover:text-white transition-colors"><X className="h-5 w-5" /></button>
            </div>

            {!importResult ? (
              <>
                <div
                  onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={e => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) handleFileUpload(f); }}
                  onClick={() => fileInputRef.current?.click()}
                  className={cn(
                    "border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all mb-4",
                    dragOver ? "border-primary bg-primary/10" : "border-primary/30 hover:border-primary/60 hover:bg-primary/5"
                  )}
                >
                  <input ref={fileInputRef} type="file" accept=".csv" className="hidden"
                    onChange={e => { const f = e.target.files?.[0]; if (f) handleFileUpload(f); }} />
                  {uploading ? (
                    <div className="flex flex-col items-center gap-3">
                      <div className="h-10 w-10 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                      <p className="text-primary font-medium">Parsing and importing leads…</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-3">
                      <div className="h-14 w-14 rounded-2xl bg-primary/15 border border-primary/30 flex items-center justify-center">
                        <FileText className="h-7 w-7 text-primary" />
                      </div>
                      <div>
                        <p className="text-white font-semibold">Drop your CSV file here</p>
                        <p className="text-sm text-muted-foreground mt-1">or click to browse files</p>
                      </div>
                    </div>
                  )}
                </div>

                {importError && (
                  <div className="mb-4 flex items-start gap-2 bg-destructive/10 border border-destructive/30 text-destructive rounded-lg p-3 text-sm">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" /> {importError}
                  </div>
                )}

                <div className="bg-secondary/50 border border-border rounded-lg p-4 text-xs text-muted-foreground space-y-1 mb-4">
                  <p className="font-semibold text-white text-sm mb-2">Expected CSV columns:</p>
                  <p><span className="text-primary">Required:</span> name, email</p>
                  <p><span className="text-primary">Optional:</span> company, industry, source, phone</p>
                  <p className="mt-2 text-xs">Column names are flexible — e.g. "full_name", "email_address", "organization" are all recognised.</p>
                </div>

                <button onClick={downloadTemplate}
                  className="flex items-center gap-2 text-sm text-primary hover:underline">
                  <Download className="h-4 w-4" /> Download CSV template
                </button>
              </>
            ) : (
              <div>
                <div className={cn("rounded-xl p-5 mb-6 border", importResult.imported > 0 ? "bg-success/10 border-success/30" : "bg-destructive/10 border-destructive/30")}>
                  <div className="flex items-center gap-3 mb-3">
                    <CheckCircle2 className={cn("h-6 w-6", importResult.imported > 0 ? "text-success" : "text-destructive")} />
                    <h3 className="font-bold text-white text-lg">Import Complete</h3>
                  </div>
                  <div className="grid grid-cols-3 gap-4 text-center">
                    <div><p className="text-2xl font-bold text-white">{importResult.total}</p><p className="text-xs text-muted-foreground">Total rows</p></div>
                    <div><p className="text-2xl font-bold text-success">{importResult.imported}</p><p className="text-xs text-muted-foreground">Imported</p></div>
                    <div><p className="text-2xl font-bold text-destructive">{importResult.skipped}</p><p className="text-xs text-muted-foreground">Skipped</p></div>
                  </div>
                </div>
                {importResult.skippedDetails.length > 0 && (
                  <div className="mb-6">
                    <p className="text-sm font-semibold text-white mb-2">Skipped rows:</p>
                    <div className="max-h-36 overflow-y-auto space-y-1">
                      {importResult.skippedDetails.map((s, i) => (
                        <div key={i} className="flex gap-2 text-xs bg-secondary/50 rounded p-2">
                          <span className="text-muted-foreground shrink-0">Row {s.row}:</span>
                          <span className="text-destructive">{s.reason}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <div className="flex gap-3">
                  <Button onClick={closeUpload} className="flex-1">Done</Button>
                  <Button variant="outline" onClick={() => { setImportResult(null); setImportError(null); if (fileInputRef.current) fileInputRef.current.value = ""; }} className="flex-1">Import Another</Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Leads List */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <h2 className="text-2xl font-display font-bold text-white">Actionable Leads</h2>
        
        <div className="flex gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search leads..." 
              className="pl-9 h-10" 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="relative">
            <select 
              className="h-10 appearance-none bg-secondary border border-border text-foreground rounded-lg pl-10 pr-8 text-sm focus:outline-none focus:border-primary"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as GetLeadsStatus)}
            >
              <option value="all">All Status</option>
              <option value="high">High Potential</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
              <option value="spam">Spam</option>
            </select>
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          </div>
          <Button onClick={() => setShowUpload(true)} className="h-10 gap-2 shrink-0">
            <Upload className="h-4 w-4" /> Import CSV
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {leadsLoading ? (
          [1,2,3].map(i => <div key={i} className="h-48 bg-secondary rounded-2xl animate-pulse"></div>)
        ) : leads?.length === 0 ? (
          <div className="col-span-full py-12 text-center text-muted-foreground bg-secondary/30 rounded-2xl border border-border border-dashed">
            No leads found matching your criteria.
          </div>
        ) : (
          leads?.map(lead => (
            <Link key={lead.id} href={`/leads/${lead.id}`} className="block group">
              <Card className="h-full border-primary/10 hover:border-primary/50 hover:bg-card/80 transition-all duration-300 relative overflow-hidden group-hover:-translate-y-1">
                {lead.isSpam && <div className="absolute top-0 right-0 bg-destructive text-white text-[10px] font-bold px-3 py-1 rounded-bl-lg">SPAM</div>}
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="font-bold text-lg text-white group-hover:text-primary transition-colors truncate pr-2">{lead.name}</h3>
                    <p className="text-sm text-muted-foreground flex items-center gap-1">
                      <Building2 className="h-3 w-3" /> {lead.company}
                    </p>
                  </div>
                  <ScoreBadge score={lead.leadScore} />
                </div>
                
                <div className="space-y-3 mb-6">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Sentiment</span>
                    <Badge variant={
                      lead.sentimentLabel === 'positive' ? 'success' : 
                      lead.sentimentLabel === 'negative' ? 'danger' : 'outline'
                    }>
                      {lead.sentimentLabel}
                    </Badge>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Industry</span>
                    <span className="text-white text-right truncate w-32">{lead.industry}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Interactions</span>
                    <span className="text-white">{lead.interactionCount}</span>
                  </div>
                </div>

                <div className="pt-4 border-t border-primary/10 flex items-center justify-between">
                  <span className="text-xs text-muted-foreground truncate flex-1 pr-2">
                    {lead.nextAction ? `Next: ${lead.nextAction}` : 'No action set'}
                  </span>
                  <ArrowRight className="h-4 w-4 text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </Card>
            </Link>
          ))
        )}
      </div>
    </Layout>
  );
}

// Subcomponent used in Dashboard
function BarChart3Icon(props: any) {
  return <BarChart3 {...props} />;
}
