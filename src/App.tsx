import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Wallet, 
  Search, 
  Brain, 
  Video, 
  Image as ImageIcon, 
  LayoutDashboard, 
  Menu, 
  X,
  CreditCard,
  History,
  Shield,
  Zap,
  LogIn,
  LogOut,
  Loader2,
  ArrowRight
} from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { auth, googleProvider, signInWithPopup, onAuthStateChanged, type User } from "./firebase";
import { chatWithSearch, chatWithThinking, generateImage, animateImage } from "./lib/gemini";
import { ContractLab } from "./components/ContractLab";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

type Section = "dashboard" | "search" | "thinking" | "media" | "contract";

export default function App() {
  const [activeSection, setActiveSection] = useState<Section>("dashboard");
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  
  // AI States
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResult, setSearchResult] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  
  const [thinkingPrompt, setThinkingPrompt] = useState("");
  const [thinkingResult, setThinkingResult] = useState("");
  const [isThinking, setIsThinking] = useState(false);

  const [imagePrompt, setImagePrompt] = useState("");
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [aspectRatio, setAspectRatio] = useState("16:9");

  const [walletAddress, setWalletAddress] = useState("Connect Para...");
  const [isWalletLoading, setIsWalletLoading] = useState(false);
  
  // Signing State
  const [isSigning, setIsSigning] = useState(false);
  const [lastSignature, setLastSignature] = useState<{message: string, sig: string} | null>(null);
  const [signError, setSignError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
      if (u) {
        initWallet(u);
      }
    });
    return unsubscribe;
  }, []);

  const initWallet = async (u: User) => {
    setIsWalletLoading(true);
    try {
      const token = await u.getIdToken();
      const res = await fetch("/api/para/create-wallet", {
        method: "POST",
        headers: { 
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json"
        }
      });
      const data = await res.json();
      setWalletAddress(data.address || "0xParaActive...");
    } catch (e) {
      console.error(e);
    } finally {
      setIsWalletLoading(false);
    }
  };

  const login = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (e) {
      console.error(e);
    }
  };

  const logout = () => auth.signOut();

  const handleSearch = async () => {
    if (!searchQuery) return;
    setIsSearching(true);
    setSearchResult("");
    try {
      const res = await chatWithSearch(searchQuery);
      setSearchResult(res || "No result found.");
    } catch (e: any) {
      setSearchResult(`Error: ${e.message}`);
    } finally {
      setIsSearching(false);
    }
  };

  const handleThinking = async () => {
    if (!thinkingPrompt) return;
    setIsThinking(true);
    setThinkingResult("");
    try {
      const res = await chatWithThinking(thinkingPrompt);
      setThinkingResult(res || "Thinking failed.");
    } catch (e: any) {
      setThinkingResult(`Error: ${e.message}`);
    } finally {
      setIsThinking(false);
    }
  };

  const handleGenerateImage = async () => {
    if (!imagePrompt) return;
    setIsGeneratingImage(true);
    try {
      const url = await generateImage(imagePrompt, aspectRatio);
      setGeneratedImageUrl(url);
    } catch (e: any) {
      console.error(e);
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const handleSignMessage = async () => {
    const msg = window.prompt("Enter a message to sign with your Para EVM wallet:");
    if (!msg) return;

    setIsSigning(true);
    setSignError(null);
    try {
      const token = await user?.getIdToken();
      const res = await fetch("/api/para/sign", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ message: msg })
      });
      const data = await res.json();
      
      if (data.error) throw new Error(data.error);
      
      setLastSignature({ message: msg, sig: data.signature });
    } catch (e: any) {
      setSignError(e.message);
      console.error(e);
    } finally {
      setIsSigning(false);
    }
  };

  if (loading) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-[#E4E3E0]">
        <Loader2 className="animate-spin text-black" size={40} />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="h-screen w-full flex overflow-hidden bg-[#E4E3E0]">
        <div className="flex-1 flex flex-col justify-center p-20">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="max-w-xl"
          >
            <h1 className="font-serif italic text-8xl line-height-tight mb-8">Para AI</h1>
            <p className="font-mono text-sm uppercase tracking-widest opacity-50 mb-12">
              Next-Gen EVM Operations // Advanced Gemini Intelligence
            </p>
            <button 
              onClick={login}
              className="flex items-center gap-4 bg-black text-white px-10 py-5 font-mono text-sm hover:opacity-90 active:scale-95 transition-all shadow-[8px_8px_0px_0px_rgba(20,20,20,0.2)]"
            >
              <LogIn size={20} />
              AUTHORIZE WITH GOOGLE
            </button>
          </motion.div>
        </div>
        <div className="w-[40%] bg-black relative hidden lg:block">
           <div className="absolute inset-0 opacity-20 pointer-events-none">
              <div className="h-full w-full bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:20px_20px]" />
           </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#E4E3E0] text-[#141414] font-sans selection:bg-[#141414] selection:text-[#E4E3E0]">
      {/* Sidebar */}
      <motion.aside 
        initial={false}
        animate={{ width: isSidebarOpen ? 280 : 80 }}
        className="fixed left-0 top-0 h-full border-r border-[#141414] bg-white z-50 flex flex-col"
      >
        <div className="p-6 border-b border-[#141414] flex items-center justify-between">
          {isSidebarOpen ? (
            <motion.h1 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }}
              className="font-serif italic font-bold text-xl tracking-tight"
            >
              PARA EVM
            </motion.h1>
          ) : <Wallet size={24} />}
          <button 
             onClick={() => setIsSidebarOpen(!isSidebarOpen)}
             className="hover:bg-gray-100 p-1 rounded transition-colors"
          >
            {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        <nav className="flex-1 px-4 py-8 space-y-2 overflow-y-auto">
          <NavItem 
            icon={<LayoutDashboard size={20} />} 
            label="Dashboard" 
            active={activeSection === "dashboard"} 
            collapsed={!isSidebarOpen}
            onClick={() => setActiveSection("dashboard")}
          />
          <NavItem 
            icon={<Search size={20} />} 
            label="AI Search" 
            active={activeSection === "search"} 
            collapsed={!isSidebarOpen}
            onClick={() => setActiveSection("search")}
          />
          <NavItem 
            icon={<Brain size={20} />} 
            label="Deep Thinking" 
            active={activeSection === "thinking"} 
            collapsed={!isSidebarOpen}
            onClick={() => setActiveSection("thinking")}
          />
          <NavItem 
            icon={<Video size={20} />} 
            label="Media Lab" 
            active={activeSection === "media"} 
            collapsed={!isSidebarOpen}
            onClick={() => setActiveSection("media")}
          />
          <NavItem 
            icon={<Shield size={20} />} 
            label="Contract Lab" 
            active={activeSection === "contract"} 
            collapsed={!isSidebarOpen}
            onClick={() => setActiveSection("contract")}
          />
        </nav>

        <div className="p-4 border-t border-[#141414]">
          <div className={cn("flex items-center gap-3", !isSidebarOpen && "justify-center")}>
            <div className="w-8 h-8 rounded-full bg-black flex items-center justify-center text-white text-[10px] font-bold">
              {user.displayName?.substring(0,2).toUpperCase()}
            </div>
            {isSidebarOpen && (
              <div className="text-xs flex-1 truncate">
                <p className="font-bold truncate">{user.displayName}</p>
                <p className="opacity-50 truncate">{user.email}</p>
              </div>
            )}
            {isSidebarOpen && (
              <button onClick={logout} className="p-1 hover:text-red-500 transition-colors">
                <LogOut size={16} />
              </button>
            )}
          </div>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main 
        className={cn(
          "transition-all duration-300 min-h-screen",
          isSidebarOpen ? "pl-[280px]" : "pl-[80px]"
        )}
      >
        <header className="h-20 border-b border-[#141414] bg-white flex items-center justify-between px-10">
          <div className="flex items-center gap-4">
            <span className="text-[10px] uppercase tracking-widest opacity-50 font-mono">Status //</span>
            <span className="text-[10px] uppercase tracking-widest text-green-600 font-mono">Para Connection Established</span>
          </div>
          <div className="flex items-center gap-6">
             {/* @ts-ignore */}
             <w3m-button />
             <div className="flex flex-col items-end">
                <span className="text-[10px] uppercase font-mono opacity-40">Active Wallet</span>
                <span className="text-xs font-mono font-bold tracking-tight">{walletAddress}</span>
             </div>
          </div>
        </header>

        <div className="p-10 max-w-7xl mx-auto">
          <AnimatePresence mode="wait">
            {activeSection === "dashboard" && (
              <motion.section
                key="dashboard"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-8"
              >
                <div className="flex justify-between items-end">
                  <div>
                    <h2 className="font-serif italic text-4xl mb-2">Portfolio Overview</h2>
                    <p className="text-sm opacity-60 font-mono italic">Ethereum Virtual Machine (EVM) Integration // Para Server</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <StatCard label="PARA ADDRESS" value={isWalletLoading ? "PENDING..." : walletAddress} icon={<CreditCard size={16} />} />
                  <StatCard label="ESTIMATED BALANCE" value="0.00 ETH" icon={<Zap size={16} />} />
                  <StatCard label="SYSTEM STATUS" value="OPERATIONAL" icon={<Shield size={16} />} />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <div className="border border-[#141414] bg-white p-6 shadow-[4px_4px_0px_0px_rgba(20,20,20,1)]">
                    <div className="flex justify-between items-center mb-6">
                      <h3 className="font-serif italic text-xl">Recent Trace</h3>
                      <History size={18} />
                    </div>
                    <div className="space-y-4">
                      {lastSignature && (
                        <ActivityItem 
                          type="Last Signature" 
                          desc={`Msg: "${lastSignature.message.substring(0, 20)}..."`} 
                          time="Now" 
                          status="Signed" 
                        />
                      )}
                      {signError && (
                        <ActivityItem 
                          type="Sign Error" 
                          desc={signError} 
                          time="Just now" 
                          status="Failed" 
                        />
                      )}
                      {walletAddress.startsWith("0x") ? (
                         <ActivityItem type="Para Init" desc="Server Managed Wallet Active" time="Recently" status="Success" />
                      ) : (
                         <div className="py-10 text-center opacity-30 font-mono text-xs italic">
                            No recent activity found.
                         </div>
                      )}
                    </div>
                  </div>

                  <div className="border border-[#141414] bg-white p-6 shadow-[4px_4px_0px_0px_rgba(20,20,20,1)]">
                    <h3 className="font-serif italic text-xl mb-6">Wallet Actions</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <ActionButton 
                        label={isSigning ? "Signing..." : "Sign Message"} 
                        intent="secondary" 
                        disabled={isSigning}
                        onClick={handleSignMessage}
                      />
                      <ActionButton label="Exec Transaction" intent="primary" />
                      <ActionButton label="Permissions" intent="secondary" />
                      <ActionButton label="Audit Log" intent="secondary" />
                    </div>
                  </div>
                </div>
              </motion.section>
            )}

            {activeSection === "search" && (
              <motion.section
                key="search"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="space-y-6"
              >
                <h2 className="font-serif italic text-4xl mb-2">AI Search Grounding</h2>
                <div className="border-2 border-black p-4 bg-white flex gap-4 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                   <input 
                     value={searchQuery}
                     onChange={(e) => setSearchQuery(e.target.value)}
                     onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                     className="flex-1 outline-none font-mono text-sm py-2" 
                     placeholder="Ask for real-time web info (e.g. Current ETH/BTC prices)..."
                   />
                   <button 
                     disabled={isSearching}
                     onClick={handleSearch}
                     className="bg-black text-white px-8 py-2 font-mono text-xs hover:bg-gray-800 transition-colors flex items-center gap-2"
                   >
                     {isSearching ? <Loader2 className="animate-spin" size={14} /> : <Search size={14} />}
                     EXECUTE
                   </button>
                </div>
                
                {searchResult && (
                  <motion.div 
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                    className="p-8 border border-black bg-white font-mono text-sm leading-relaxed whitespace-pre-wrap"
                  >
                    {searchResult}
                  </motion.div>
                )}
                
                {!searchResult && !isSearching && (
                  <div className="mt-8 opacity-40 text-center py-40 border border-dashed border-black">
                     <p className="font-mono text-xs italic">Awaiting Search grounded query sequence...</p>
                  </div>
                )}
              </motion.section>
            )}

            {activeSection === "thinking" && (
              <motion.section
                key="thinking"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-6 max-w-4xl"
              >
                <div className="flex items-center gap-4 mb-4">
                  <h2 className="font-serif italic text-4xl">Deep Thinking</h2>
                  <span className="bg-purple-100 text-purple-700 text-[10px] font-mono px-2 py-0.5 border border-purple-200 uppercase font-bold tracking-tighter">Gemini 3.1 Pro // HIGH_REASONING</span>
                </div>
                <div className="border border-[#141414] bg-[#141414] text-white p-8">
                   <p className="font-mono text-sm leading-relaxed opacity-80">
                      High thinking mode maximizes reasoning chains for complex logic, auditing, and architectural synthesis. 
                   </p>
                </div>
                <div className="space-y-4">
                  <div className="bg-white border border-black min-h-[400px] flex flex-col p-6 font-mono text-sm shadow-[6px_6px_0px_0px_rgba(168,85,247,0.2)]">
                     <div className="flex-1 overflow-y-auto mb-4 pr-1">
                        {isThinking ? (
                          <div className="flex flex-col items-center justify-center h-full gap-4 opacity-50">
                            <Loader2 className="animate-spin" size={24} />
                            <span>Processing intensive reasoning loop...</span>
                          </div>
                        ) : thinkingResult ? (
                          <div className="whitespace-pre-wrap leading-relaxed">
                            {thinkingResult}
                          </div>
                        ) : (
                          <div className="h-full flex items-center justify-center opacity-20 italic">
                             Initialize cognitive trace to begin reasoning...
                          </div>
                        )}
                     </div>
                     <div className="pt-6 border-t border-gray-100 flex gap-4">
                        <textarea 
                          value={thinkingPrompt}
                          onChange={(e) => setThinkingPrompt(e.target.value)}
                          className="flex-1 outline-none resize-none h-12 py-2" 
                          placeholder="Audit the following smart contract for re-entrancy bugs..."
                        />
                        <button 
                          disabled={isThinking}
                          onClick={handleThinking}
                          className="bg-black text-white px-10 self-end h-12 hover:opacity-80 transition-opacity font-mono text-xs flex items-center gap-2"
                        >
                           {isThinking ? "REASONING..." : "EXECUTE"}
                           {!isThinking && <ArrowRight size={14} />}
                        </button>
                     </div>
                  </div>
                </div>
              </motion.section>
            )}

            {activeSection === "media" && (
              <motion.section
                key="media"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-10"
              >
                <div>
                   <h2 className="font-serif italic text-4xl mb-4">Media Lab</h2>
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      {/* Image Gen */}
                      <div className="border border-black bg-white p-8 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]">
                         <div className="flex items-center gap-2 mb-6 text-gray-400">
                            <ImageIcon size={18} />
                            <span className="font-mono text-[10px] uppercase">Image Synthesis // Gemini 3.1 Flash</span>
                         </div>
                         <div className="space-y-4">
                            <input 
                              value={imagePrompt}
                              onChange={(e) => setImagePrompt(e.target.value)}
                              className="w-full border-b border-black pb-2 outline-none text-sm font-mono" 
                              placeholder="Describe vision (e.g. Neon EVM node)..." 
                            />
                            <div className="flex justify-between items-center gap-4 pt-2">
                               <select 
                                 value={aspectRatio}
                                 onChange={(e) => setAspectRatio(e.target.value)}
                                 className="font-mono text-[10px] border border-black px-2 py-1 outline-none"
                               >
                                  <option value="1:1">1:1 (Square)</option>
                                  <option value="16:9">16:9 (Cinema)</option>
                                  <option value="9:16">9:16 (Phone)</option>
                                  <option value="21:9">21:9 (Ultrawide)</option>
                                </select>
                                <button 
                                  disabled={isGeneratingImage}
                                  onClick={handleGenerateImage}
                                  className="bg-black text-white px-8 py-3 text-[10px] font-mono font-bold tracking-widest hover:opacity-80 transition-opacity"
                                >
                                  {isGeneratingImage ? "SYNTHESIZING..." : "GENERATE"}
                                </button>
                            </div>
                         </div>
                         <div className="mt-8 aspect-video bg-gray-50 border border-dashed border-gray-200 overflow-hidden relative">
                            {generatedImageUrl ? (
                              <img src={generatedImageUrl} className="w-full h-full object-cover" alt="Generated" />
                            ) : (
                               <div className="absolute inset-0 flex items-center justify-center opacity-20 text-[10px] font-mono uppercase tracking-[0.2em]">
                                 {isGeneratingImage ? "Matrix Allocation Active" : "Canvas Offline"}
                               </div>
                            )}
                         </div>
                      </div>

                      {/* Video Gen (Veo) */}
                      <div className="border border-black bg-[#141414] text-white p-8 shadow-[6px_6px_0px_0px_rgba(255,255,255,0.1)]">
                         <div className="flex items-center gap-2 mb-6 text-gray-500">
                            <Video size={18} />
                            <span className="font-mono text-[10px] uppercase tracking-widest">Veo Video Engine</span>
                         </div>
                         <div className="space-y-6">
                            <label className="block border border-gray-700 border-dashed p-10 text-center cursor-pointer hover:border-gray-500 transition-colors group">
                               <p className="font-mono text-[10px] opacity-40 group-hover:opacity-100 transition-opacity">DROP IMAGE TO ANIMATE // UPLOAD</p>
                               <input type="file" className="hidden" accept="image/*" />
                            </label>
                            <input className="w-full bg-transparent border-b border-gray-700 pb-2 outline-none text-sm font-mono placeholder:text-gray-700" placeholder="Motion prompt (e.g. Pulse glowing cables)..." />
                            <button className="w-full bg-white text-black py-4 font-mono text-[10px] font-bold tracking-widest hover:bg-gray-200 transition-colors uppercase">
                               INITIALIZE VEO SEQUENCE
                            </button>
                            <p className="text-[9px] font-mono text-gray-500 italic text-center">Note: Video generation requires high-intensity GPU compute (~2m wait)</p>
                         </div>
                      </div>
                   </div>
                </div>
              </motion.section>
            )}
            {activeSection === "contract" && (
              <motion.section
                key="contract"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <ContractLab />
              </motion.section>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

function NavItem({ icon, label, active, collapsed, onClick }: any) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-4 px-3 py-3 rounded-md transition-all active:scale-[0.98]",
        active ? "bg-[#141414] text-white shadow-[4px_4px_0px_0px_rgba(0,0,0,0.2)]" : "hover:bg-gray-100",
        collapsed && "justify-center"
      )}
    >
      <span className={cn("flex-shrink-0 transition-colors", active ? "text-white" : "text-gray-400 group-hover:text-black")}>
        {icon}
      </span>
      {!collapsed && (
        <span className="font-mono text-[10px] tracking-tight uppercase font-medium">
          {label}
        </span>
      )}
    </button>
  );
}

function StatCard({ label, value, icon }: any) {
  return (
    <div className="border border-[#141414] bg-white p-6 shadow-[4px_4px_0px_0px_rgba(20,20,20,1)] hover:-translate-x-1 hover:-translate-y-1 transition-transform">
      <div className="flex items-center gap-2 opacity-40 mb-3">
        {icon}
        <span className="font-mono text-[10px] uppercase tracking-widest">{label}</span>
      </div>
      <p className="text-xl font-mono font-bold truncate">{value}</p>
    </div>
  );
}

function ActivityItem({ type, desc, time, status }: any) {
  return (
    <div className="flex items-center justify-between border-b border-gray-100 pb-3 last:border-0 hover:bg-gray-50 p-2 -mx-2 rounded transition-colors">
      <div className="flex flex-col">
        <span className="text-[10px] font-mono text-gray-400 uppercase tracking-tighter">{type}</span>
        <span className="text-xs font-medium">{desc}</span>
      </div>
      <div className="text-right">
        <span className="text-[10px] font-mono block opacity-50">{time}</span>
        {status && <span className="text-[10px] font-mono text-green-600 font-bold uppercase">{status}</span>}
      </div>
    </div>
  );
}

function ActionButton({ label, intent, onClick, disabled }: any) {
  return (
    <button 
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "font-mono text-[10px] py-3 border border-black transition-all active:translate-y-0 active:shadow-none uppercase font-bold tracking-widest",
        intent === "primary" ? "bg-black text-white hover:bg-gray-800" : "bg-white text-black hover:bg-gray-100",
        "shadow-[2px_2px_0px_0px_rgba(20,20,20,1)]",
        disabled && "opacity-50 cursor-not-allowed"
      )}
    >
      {label}
    </button>
  );
}
