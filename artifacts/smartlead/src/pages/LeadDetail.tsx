import { useState } from "react";
import { useParams, Link } from "wouter";
import { useGetLead, useGetLeadInteractions, useAddInteraction, AddInteractionRequestInteractionType } from "@workspace/api-client-react";
import { Layout } from "@/components/Layout";
import { Card, Badge, ScoreBadge, Button, Input } from "@/components/ui";
import { ArrowLeft, Building2, Mail, Phone, Globe, Calendar, MessageSquarePlus, Clock, Zap, CheckCircle2, AlertTriangle, Sparkles } from "lucide-react";
import { format } from "date-fns";

export default function LeadDetail() {
  const { id } = useParams<{ id: string }>();
  const leadId = parseInt(id, 10);

  const { data: lead, isLoading: leadLoading, refetch: refetchLead } = useGetLead(leadId);
  const { data: interactions, isLoading: interactionsLoading, refetch: refetchInteractions } = useGetLeadInteractions(leadId);
  const addInteraction = useAddInteraction();

  const [newNote, setNewNote] = useState("");
  const [interactionType, setInteractionType] = useState<AddInteractionRequestInteractionType>("call");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAddInteraction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.trim()) return;
    
    setIsSubmitting(true);
    try {
      await addInteraction.mutateAsync({
        id: leadId,
        data: { notes: newNote, interactionType }
      });
      setNewNote("");
      refetchLead();
      refetchInteractions();
    } catch (error) {
      console.error("Failed to add interaction", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (leadLoading) {
    return (
      <Layout>
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-32 bg-secondary rounded"></div>
          <div className="h-64 bg-card rounded-2xl"></div>
        </div>
      </Layout>
    );
  }

  if (!lead) {
    return (
      <Layout>
        <div className="text-center py-20">
          <h2 className="text-2xl font-bold text-white mb-2">Lead not found</h2>
          <Link href="/dashboard"><Button variant="outline">Back to Dashboard</Button></Link>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="mb-6">
        <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors cursor-pointer mb-4">
          <ArrowLeft className="h-4 w-4" /> Back to pipeline
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column - Profile */}
        <div className="space-y-6">
          <Card className="relative overflow-hidden border-primary/20">
            {/* Header BG */}
            <div className="absolute top-0 left-0 right-0 h-24 bg-gradient-to-br from-primary/20 to-transparent"></div>
            
            <div className="relative z-10 pt-4 flex flex-col items-center text-center">
              <div className="h-20 w-20 rounded-full bg-secondary border-4 border-background flex items-center justify-center text-2xl font-bold text-primary mb-4 shadow-xl">
                {lead.name.split(' ').map(n => n[0]).join('').substring(0, 2)}
              </div>
              <h1 className="text-2xl font-display font-bold text-white">{lead.name}</h1>
              <p className="text-primary font-medium flex items-center gap-1 mt-1 justify-center">
                <Building2 className="h-4 w-4" /> {lead.company}
              </p>
              
              <div className="flex gap-2 mt-4">
                <Badge variant={lead.status === 'high' ? 'success' : lead.status === 'spam' ? 'danger' : 'default'}>
                  {lead.status.toUpperCase()}
                </Badge>
                {lead.adminVerified && (
                  <Badge variant="outline" className="border-primary/50 text-primary">
                    <CheckCircle2 className="h-3 w-3 mr-1" /> Verified
                  </Badge>
                )}
              </div>
            </div>

            <div className="mt-8 space-y-4 pt-6 border-t border-primary/10">
              <div className="flex items-start gap-3">
                <Mail className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-xs text-muted-foreground">Email</p>
                  <a href={`mailto:${lead.email}`} className="text-sm text-white hover:text-primary transition-colors">{lead.email}</a>
                </div>
              </div>
              {lead.phone && (
                <div className="flex items-start gap-3">
                  <Phone className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-xs text-muted-foreground">Phone</p>
                    <a href={`tel:${lead.phone}`} className="text-sm text-white hover:text-primary transition-colors">{lead.phone}</a>
                  </div>
                </div>
              )}
              <div className="flex items-start gap-3">
                <Globe className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-xs text-muted-foreground">Source</p>
                  <p className="text-sm text-white capitalize">{lead.source}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Building2 className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-xs text-muted-foreground">Industry</p>
                  <p className="text-sm text-white">{lead.industry}</p>
                </div>
              </div>
            </div>
          </Card>

          {/* AI Insights Card */}
          <Card className="bg-gradient-to-b from-card to-card border border-primary/30 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
              <BrainCircuitIcon className="h-32 w-32" />
            </div>
            
            <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-6">
              <Sparkles className="h-5 w-5 text-primary" />
              AI Insights
            </h3>
            
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Predictive Score</p>
                <div className="flex items-end gap-2">
                  <ScoreBadge score={lead.leadScore} />
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm text-muted-foreground mb-1">Sentiment</p>
                <Badge variant={
                  lead.sentimentLabel === 'positive' ? 'success' : 
                  lead.sentimentLabel === 'negative' ? 'danger' : 'outline'
                } className="text-sm px-3 py-1">
                  {lead.sentimentLabel} ({(lead.sentimentScore * 100).toFixed(0)}%)
                </Badge>
              </div>
            </div>

            {lead.adminNote && (
              <div className="mt-4 p-3 bg-secondary rounded-lg border border-border">
                <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">
                  <AlertTriangle className="h-3 w-3 text-warning" />
                  Admin Override Note
                </div>
                <p className="text-sm text-white italic">"{lead.adminNote}"</p>
              </div>
            )}
          </Card>
        </div>

        {/* Right Column - Interactions */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-4">
              <MessageSquarePlus className="h-5 w-5 text-primary" />
              Log Interaction
            </h3>
            <form onSubmit={handleAddInteraction} className="space-y-4">
              <div className="flex gap-3">
                <select 
                  className="w-1/3 h-12 appearance-none bg-input/50 border border-primary/20 text-white rounded-lg px-4 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all"
                  value={interactionType}
                  onChange={(e) => setInteractionType(e.target.value as AddInteractionRequestInteractionType)}
                >
                  <option value="call">Phone Call</option>
                  <option value="email">Email</option>
                  <option value="meeting">Meeting</option>
                  <option value="demo">Product Demo</option>
                  <option value="follow_up">Follow Up</option>
                </select>
                <div className="flex-1 relative">
                  <Input 
                    placeholder="Enter notes... AI will analyze sentiment instantly." 
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    required
                  />
                  <Sparkles className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-primary/50" />
                </div>
              </div>
              <div className="flex justify-end">
                <Button type="submit" isLoading={isSubmitting}>
                  Log & Analyze
                </Button>
              </div>
            </form>
          </Card>

          <div className="space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Clock className="h-5 w-5 text-primary" />
              Interaction History
            </h3>

            {interactionsLoading ? (
               <div className="animate-pulse space-y-4">
                 {[1,2].map(i => <div key={i} className="h-24 bg-secondary rounded-xl"></div>)}
               </div>
            ) : interactions?.length === 0 ? (
              <div className="text-center py-10 bg-secondary/20 rounded-xl border border-dashed border-border">
                <p className="text-muted-foreground">No interactions logged yet.</p>
              </div>
            ) : (
              <div className="relative pl-6 space-y-6 before:absolute before:inset-0 before:ml-2 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-primary before:via-primary/20 before:to-transparent">
                {interactions?.map((interaction, index) => (
                  <div key={interaction.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                    {/* Timeline Dot */}
                    <div className="flex items-center justify-center w-5 h-5 rounded-full border-2 border-background bg-primary shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 absolute -left-2.5 md:left-1/2 z-10"></div>
                    
                    {/* Card */}
                    <Card className="w-[calc(100%-2rem)] md:w-[calc(50%-2rem)] p-5 border-primary/10 group-hover:border-primary/30 transition-colors">
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="capitalize text-xs">{interaction.interactionType.replace('_', ' ')}</Badge>
                          <span className="text-xs text-muted-foreground">{format(new Date(interaction.createdAt), "MMM d, h:mm a")}</span>
                        </div>
                        <Badge variant={
                          interaction.sentimentLabel === 'positive' ? 'success' : 
                          interaction.sentimentLabel === 'negative' ? 'danger' : 'outline'
                        } className="text-[10px] uppercase">
                          {interaction.sentimentLabel}
                        </Badge>
                      </div>
                      <p className="text-sm text-white/90 leading-relaxed mt-3">"{interaction.notes}"</p>
                      
                      {interaction.keyPhrases && (
                        <div className="mt-4 pt-3 border-t border-white/5 flex items-start gap-2">
                          <Zap className="h-4 w-4 text-warning shrink-0 mt-0.5" />
                          <p className="text-xs text-muted-foreground italic flex-1">
                            Extracted: {interaction.keyPhrases}
                          </p>
                        </div>
                      )}
                    </Card>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}

function BrainCircuitIcon(props: any) {
  return <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-5.224 4.469 4 4 0 0 0 7.218 2.012 3 3 0 1 0 4.003-6.606Z"/><path d="M12 19a3 3 0 1 0 5.997-.125 4 4 0 0 0 5.224-4.469 4 4 0 0 0-7.218-2.012 3 3 0 1 0-4.003 6.606Z"/><path d="M12 5v14"/><path d="m9 9 6 6"/><path d="m15 9-6 6"/></svg>;
}
