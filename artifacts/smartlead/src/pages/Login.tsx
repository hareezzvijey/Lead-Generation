import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Button, Input, Card } from "@/components/ui";
import { Sparkles, Mail, Lock, UserCog } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "wouter";

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isAdminLogin, setIsAdminLogin] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    try {
      await login({ email, password, isAdmin: isAdminLogin });
    } catch (err: any) {
      setError(err?.response?.data?.error || "Invalid credentials");
    } finally {
      setIsLoading(false);
    }
  };

  const loadDemo = (type: 'user' | 'admin') => {
    if (type === 'user') {
      setEmail("sales@demo.com");
      setPassword("demo123");
      setIsAdminLogin(false);
    } else {
      setEmail("admin@smartlead.ai");
      setPassword("admin123");
      setIsAdminLogin(true);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden bg-background">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/20 via-background to-background"></div>
      
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        className="relative z-10 w-full max-w-md px-4"
      >
        <div className="text-center mb-10">
          <Link href="/" className="inline-flex items-center gap-2 text-3xl font-display font-bold text-white mb-2 cursor-pointer">
            <Sparkles className="h-8 w-8 text-primary" />
            SmartLead<span className="text-primary">.ai</span>
          </Link>
          <p className="text-muted-foreground">Sign in to your account</p>
        </div>

        <Card className="p-8 border-primary/20 shadow-[0_0_50px_rgba(0,229,160,0.05)] relative overflow-hidden">
          {/* Decorative glow */}
          <div className="absolute -top-24 -right-24 w-48 h-48 bg-primary/20 blur-3xl rounded-full"></div>

          <form onSubmit={handleSubmit} className="space-y-6 relative z-10">
            <div className="flex rounded-lg bg-secondary p-1 border border-border">
              <button
                type="button"
                onClick={() => setIsAdminLogin(false)}
                className={`flex-1 text-sm font-medium py-2 rounded-md transition-all ${!isAdminLogin ? 'bg-primary text-primary-foreground shadow-md' : 'text-muted-foreground hover:text-white'}`}
              >
                Sales Rep
              </button>
              <button
                type="button"
                onClick={() => setIsAdminLogin(true)}
                className={`flex-1 flex items-center justify-center gap-2 text-sm font-medium py-2 rounded-md transition-all ${isAdminLogin ? 'bg-primary text-primary-foreground shadow-md' : 'text-muted-foreground hover:text-white'}`}
              >
                <UserCog className="h-4 w-4" /> Admin
              </button>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/30 text-destructive text-sm text-center">
                {error}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                  <Input 
                    type="email" 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10" 
                    placeholder="name@company.com" 
                    required 
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                  <Input 
                    type="password" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10" 
                    placeholder="••••••••" 
                    required 
                  />
                </div>
              </div>
            </div>

            <Button type="submit" className="w-full h-12 text-lg" isLoading={isLoading}>
              Sign In
            </Button>
          </form>

          <div className="mt-8 pt-6 border-t border-border relative z-10">
            <p className="text-xs text-center text-muted-foreground mb-4">Quick Demo Access</p>
            <div className="grid grid-cols-2 gap-3">
              <Button variant="secondary" size="sm" onClick={() => loadDemo('user')}>Demo User</Button>
              <Button variant="secondary" size="sm" onClick={() => loadDemo('admin')}>Demo Admin</Button>
            </div>
          </div>
        </Card>
      </motion.div>
    </div>
  );
}
