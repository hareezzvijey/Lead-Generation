import { useState } from "react";
import { useAdminGetLeads, useAdminUpdateScore, Lead } from "@workspace/api-client-react";
import { Layout } from "@/components/Layout";
import { Card, Badge, ScoreBadge, Button, Input } from "@/components/ui";
import { ShieldAlert, Edit2, X, Check, Search } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { Link, useLocation } from "wouter";

export default function Admin() {
  const { isAdmin } = useAuth();
  const [, setLocation] = useLocation();
  const [search, setSearch] = useState("");
  
  if (!isAdmin) {
    setLocation("/dashboard");
    return null;
  }

  const { data: leads, isLoading, refetch } = useAdminGetLeads();
  const updateScore = useAdminUpdateScore();

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState({
    leadScore: 0,
    sentimentScore: 0,
    sentimentLabel: "neutral" as "positive" | "neutral" | "negative",
    adminNote: "",
    isSpam: false
  });

  const startEditing = (lead: Lead) => {
    setEditingId(lead.id);
    setEditForm({
      leadScore: lead.leadScore,
      sentimentScore: lead.sentimentScore,
      sentimentLabel: lead.sentimentLabel,
      adminNote: lead.adminNote || "",
      isSpam: lead.isSpam
    });
  };

  const cancelEditing = () => {
    setEditingId(null);
  };

  const handleSave = async (id: number) => {
    try {
      await updateScore.mutateAsync({
        id,
        data: editForm
      });
      setEditingId(null);
      refetch();
    } catch (error) {
      console.error("Failed to update score", error);
    }
  };

  const filteredLeads = leads?.filter(l => 
    l.name.toLowerCase().includes(search.toLowerCase()) || 
    l.company.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-white flex items-center gap-3">
          <ShieldAlert className="h-8 w-8 text-warning" />
          Admin Override Panel
        </h1>
        <p className="text-muted-foreground mt-2">Verify and manually adjust AI-generated scores. These updates train the model.</p>
      </div>

      <Card className="border-primary/20 overflow-hidden p-0">
        <div className="p-4 border-b border-border flex justify-between items-center bg-card/50">
          <div className="relative w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search by name or company..." 
              className="pl-9 h-9 text-sm" 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Badge variant="outline" className="text-warning border-warning">Superuser Access</Badge>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase bg-secondary/50 border-b border-border">
              <tr>
                <th className="px-6 py-4 font-medium">Lead</th>
                <th className="px-6 py-4 font-medium text-center">Score</th>
                <th className="px-6 py-4 font-medium text-center">Sentiment</th>
                <th className="px-6 py-4 font-medium">Spam / Verified</th>
                <th className="px-6 py-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-muted-foreground">Loading leads data...</td>
                </tr>
              ) : filteredLeads?.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-muted-foreground">No leads found.</td>
                </tr>
              ) : (
                filteredLeads?.map((lead) => (
                  <tr key={lead.id} className={`border-b border-border hover:bg-white/5 transition-colors ${editingId === lead.id ? 'bg-primary/5' : ''}`}>
                    <td className="px-6 py-4">
                      <div className="font-bold text-white">{lead.name}</div>
                      <div className="text-muted-foreground">{lead.company}</div>
                      {editingId === lead.id && (
                        <input 
                          type="text" 
                          placeholder="Reason for override..."
                          className="mt-2 w-full bg-input border border-primary/30 rounded px-2 py-1 text-xs text-white"
                          value={editForm.adminNote}
                          onChange={(e) => setEditForm({...editForm, adminNote: e.target.value})}
                        />
                      )}
                      {lead.adminNote && editingId !== lead.id && (
                        <div className="mt-1 text-xs text-warning italic break-words max-w-[200px]">Note: {lead.adminNote}</div>
                      )}
                    </td>
                    
                    <td className="px-6 py-4 text-center">
                      {editingId === lead.id ? (
                        <input 
                          type="number" 
                          min="0" max="100"
                          className="w-16 bg-input border border-primary/50 rounded px-2 py-1 text-center text-white"
                          value={editForm.leadScore}
                          onChange={(e) => setEditForm({...editForm, leadScore: parseInt(e.target.value) || 0})}
                        />
                      ) : (
                        <div className="flex justify-center"><ScoreBadge score={lead.leadScore} /></div>
                      )}
                    </td>

                    <td className="px-6 py-4 text-center">
                      {editingId === lead.id ? (
                        <div className="flex flex-col gap-2 items-center">
                          <select 
                            className="bg-input border border-primary/50 rounded px-2 py-1 text-xs text-white outline-none"
                            value={editForm.sentimentLabel}
                            onChange={(e) => setEditForm({...editForm, sentimentLabel: e.target.value as any})}
                          >
                            <option value="positive">Positive</option>
                            <option value="neutral">Neutral</option>
                            <option value="negative">Negative</option>
                          </select>
                          <input 
                            type="number" 
                            step="0.1" min="-1" max="1"
                            className="w-16 bg-input border border-primary/50 rounded px-2 py-1 text-center text-xs text-white"
                            value={editForm.sentimentScore}
                            onChange={(e) => setEditForm({...editForm, sentimentScore: parseFloat(e.target.value) || 0})}
                          />
                        </div>
                      ) : (
                        <Badge variant={
                          lead.sentimentLabel === 'positive' ? 'success' : 
                          lead.sentimentLabel === 'negative' ? 'danger' : 'outline'
                        }>
                          {lead.sentimentLabel}
                        </Badge>
                      )}
                    </td>

                    <td className="px-6 py-4">
                      {editingId === lead.id ? (
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input 
                            type="checkbox" 
                            className="rounded border-primary/50 bg-input text-primary focus:ring-primary h-4 w-4"
                            checked={editForm.isSpam}
                            onChange={(e) => setEditForm({...editForm, isSpam: e.target.checked})}
                          />
                          <span className="text-xs text-white">Mark as Spam</span>
                        </label>
                      ) : (
                        <div className="flex flex-col gap-1">
                          {lead.isSpam ? 
                            <Badge variant="danger" className="w-fit">SPAM</Badge> : 
                            <span className="text-muted-foreground text-xs">Not spam</span>
                          }
                          {lead.adminVerified && <Badge variant="outline" className="text-primary border-primary/30 w-fit text-[10px]">Verified</Badge>}
                        </div>
                      )}
                    </td>

                    <td className="px-6 py-4 text-right">
                      {editingId === lead.id ? (
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="sm" onClick={cancelEditing} className="h-8 w-8 p-0">
                            <X className="h-4 w-4" />
                          </Button>
                          <Button variant="primary" size="sm" onClick={() => handleSave(lead.id)} className="h-8 w-8 p-0" isLoading={updateScore.isPending}>
                            <Check className="h-4 w-4" />
                          </Button>
                        </div>
                      ) : (
                        <Button variant="outline" size="sm" onClick={() => startEditing(lead)} className="h-8 px-3 text-xs gap-1">
                          <Edit2 className="h-3 w-3" /> Override
                        </Button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </Layout>
  );
}
