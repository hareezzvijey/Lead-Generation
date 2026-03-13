import { Link } from "wouter";
import { Button } from "@/components/ui";
import { Sparkles, ArrowRight, BarChart3, BrainCircuit, ShieldCheck } from "lucide-react";
import { motion } from "framer-motion";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden">
      {/* Background Image & Overlay */}
      <div className="absolute inset-0 z-0">
        <img 
          src={`${import.meta.env.BASE_URL}images/hero-bg.png`} 
          alt="Abstract tech background" 
          className="w-full h-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-background/80 via-background/95 to-background"></div>
      </div>

      <header className="relative z-10 container mx-auto px-6 py-6 flex justify-between items-center">
        <div className="flex items-center gap-2 text-2xl font-display font-bold text-white">
          <Sparkles className="h-7 w-7 text-primary animate-pulse" />
          SmartLead<span className="text-primary">.ai</span>
        </div>
        <nav className="hidden md:flex gap-8 text-sm font-medium text-muted-foreground">
          <a href="#features" className="hover:text-primary transition-colors">Features</a>
          <a href="#how-it-works" className="hover:text-primary transition-colors">How it works</a>
        </nav>
        <Link href="/login">
          <Button variant="outline" className="rounded-full">Sign In</Button>
        </Link>
      </header>

      <main className="flex-grow relative z-10 flex flex-col justify-center container mx-auto px-6 py-20">
        <div className="max-w-3xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-6">
              <span className="flex h-2 w-2 rounded-full bg-primary animate-ping"></span>
              AI-Powered Lead Scoring
            </div>
            <h1 className="text-5xl md:text-7xl font-display font-bold leading-tight mb-6">
              Identify your <br />
              <span className="text-gradient">highest converting</span> <br />
              leads instantly.
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground mb-10 max-w-2xl leading-relaxed">
              Stop guessing who to call next. SmartLead analyzes interactions, extracts sentiment, and scores your pipeline so your sales team can focus on closing.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4">
              <Link href="/login">
                <Button size="lg" className="w-full sm:w-auto rounded-full gap-2 group">
                  Enter Platform
                  <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>

        <motion.div 
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="mt-32 grid grid-cols-1 md:grid-cols-3 gap-8"
        >
          {[
            { icon: BrainCircuit, title: "Sentiment Analysis", desc: "NLP automatically detects positive, neutral, or negative buying signals from call notes." },
            { icon: BarChart3, title: "Predictive Scoring", desc: "Dynamic 0-100 scoring based on firmographics, engagement, and AI-derived sentiment." },
            { icon: ShieldCheck, title: "Admin Verification", desc: "Human-in-the-loop overrides ensure the AI learns and adapts to your specific business model." }
          ].map((feature, i) => (
            <div key={i} className="glass-card rounded-2xl p-8 hover:-translate-y-2 transition-transform duration-300">
              <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center mb-6 border border-primary/20">
                <feature.icon className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-xl font-bold text-white mb-3">{feature.title}</h3>
              <p className="text-muted-foreground leading-relaxed">{feature.desc}</p>
            </div>
          ))}
        </motion.div>
      </main>
    </div>
  );
}
