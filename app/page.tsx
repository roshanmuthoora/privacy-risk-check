"use client";

import { useState, useEffect } from 'react';
import { Shield, Globe, Eye, Fingerprint, Search, Lock, Bot, Loader2 } from "lucide-react";

// --- 1. UTILITIES (Helpers) ---
function cn(...classes: (string | undefined | null | false)[]) {
  return classes.filter(Boolean).join(' ');
}

function cyrb53(str: string, seed = 0) {
  let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
  for (let i = 0, ch; i < str.length; i++) {
    ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}

// --- 2. COMPONENTS ---
function PrivacyScore({ score }: { score: number }) {
  let color = "text-red-500";
  if (score > 50) color = "text-yellow-500";
  if (score > 80) color = "text-green-500";

  return (
    <div className="flex flex-col items-center justify-center p-6 bg-white rounded-xl shadow-sm border border-slate-200">
      <h3 className="text-slate-500 font-medium mb-2">Privacy Safety Score</h3>
      <div className={cn("text-6xl font-bold", color)}>
        {score}<span className="text-2xl text-slate-400">/100</span>
      </div>
      <div className="w-full bg-slate-100 h-2 mt-4 rounded-full overflow-hidden">
        <div className={cn("h-full transition-all duration-1000", score > 80 ? 'bg-green-500' : score > 50 ? 'bg-yellow-500' : 'bg-red-500')} style={{ width: `${score}%` }} />
      </div>
    </div>
  );
}

function AnalysisCard({ title, data, toolKey, children }: any) {
  const [aiExplanation, setAiExplanation] = useState<string | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);

  const askAi = async () => {
    setLoadingAi(true);
    try {
      const res = await fetch('/api/explain', {
        method: 'POST',
        body: JSON.stringify({ data, tool: toolKey }),
      });
      const json = await res.json();
      setAiExplanation(json.explanation);
    } catch (e) {
      setAiExplanation("AI service temporarily unavailable.");
    } finally {
      setLoadingAi(false);
    }
  };

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold text-slate-800">{title}</h2>
        <button onClick={askAi} className="flex items-center gap-2 text-sm bg-indigo-50 text-indigo-600 px-3 py-1 rounded-full hover:bg-indigo-100 transition">
          {loadingAi ? <Loader2 className="w-4 h-4 animate-spin" /> : <Bot className="w-4 h-4" />}
          AI Explain
        </button>
      </div>
      <div className="mb-4">{children}</div>
      {aiExplanation && (
        <div className="mt-4 p-4 bg-slate-50 rounded-lg border border-slate-200 text-slate-700 text-sm leading-relaxed">
          <strong className="block text-indigo-600 mb-1 flex items-center gap-2"><Bot className="w-4 h-4" /> AI Analysis</strong>
          {aiExplanation}
        </div>
      )}
    </div>
  );
}

// --- 3. MAIN DASHBOARD ---
export default function Dashboard() {
  // IP Data State
  const [ipData, setIpData] = useState<any>(null);
  const [ipLoading, setIpLoading] = useState(true);
  
  // WebRTC State
  const [publicIPs, setPublicIPs] = useState<string[]>([]);
  const [webrtcLeaked, setWebrtcLeaked] = useState(false);

  // Fingerprint State
  const [fingerprint, setFingerprint] = useState<any>(null);

  // Lookup State
  const [lookupIp, setLookupIp] = useState("");
  const [lookupResult, setLookupResult] = useState<any>(null);

  // Score
  const [score, setScore] = useState(100);

  // --- Logic Effects ---
  useEffect(() => {
    // 1. Fetch IP Data
    fetch('https://ipwhois.app/json/')
      .then((res) => res.json())
      .then((json) => {
        setIpData({
          ip: json.ip, city: json.city, region: json.region, country: json.country,
          org: json.isp, asn: json.asn, timezone: json.timezone_gmt,
          is_proxy: json.type !== 'ISP' && json.type !== 'Broadband'
        });
        setIpLoading(false);
      })
      .catch(() => setIpLoading(false));

    // 2. WebRTC Check
    const pc = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.l.google.com:19302" }] });
    pc.createDataChannel("");
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        const ipRegex = /([0-9]{1,3}(\.[0-9]{1,3}){3})/g;
        const match = ipRegex.exec(event.candidate.candidate);
        if (match) {
          const ip = match[1];
          if (!ip.startsWith("192.168.") && !ip.startsWith("10.") && !ip.startsWith("172.")) {
             setPublicIPs(prev => [...new Set([...prev, ip])]);
             setWebrtcLeaked(true);
          }
        }
      }
    };
    pc.createOffer().then(o => pc.setLocalDescription(o));

    // 3. Fingerprint
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    let canvasHash = 'error';
    if (ctx) {
      ctx.fillText("PrivacyCheck", 2, 15);
      canvasHash = cyrb53(canvas.toDataURL()).toString();
    }
    const raw = `${navigator.userAgent}-${window.screen.width}x${window.screen.height}-${Intl.DateTimeFormat().resolvedOptions().timeZone}-${canvasHash}`;
    setFingerprint({
      id: cyrb53(raw).toString(),
      screenRes: `${window.screen.width}x${window.screen.height}`,
      languages: navigator.languages.join(','),
      canvasHash
    });

  }, []);

  useEffect(() => {
    let s = 100;
    if (webrtcLeaked) s -= 30;
    if (ipData && !ipData.is_proxy) s -= 20;
    if (fingerprint) s -= 10;
    setScore(Math.max(0, s));
  }, [ipData, webrtcLeaked, fingerprint]);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupResult("loading");
    const res = await fetch(`/api/lookup?ip=${lookupIp}`);
    setLookupResult(await res.json());
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-20 p-4 md:p-8">
      <header className="max-w-6xl mx-auto mb-8 flex items-center gap-2 text-indigo-600">
        <Shield className="w-8 h-8 fill-current" />
        <h1 className="text-2xl font-bold">PrivacyRiskCheck.ai</h1>
      </header>

      <main className="max-w-6xl mx-auto space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <PrivacyScore score={score} />
          <div className="md:col-span-2 bg-indigo-600 rounded-xl p-8 text-white shadow-lg flex flex-col justify-center">
             <h2 className="text-3xl font-bold mb-2">{score > 80 ? "Secure" : "Risks Detected"}</h2>
             <p className="text-indigo-100 text-lg mb-6">{score > 80 ? "Your connection appears safe." : "Your IP or Browser is leaking data."}</p>
             <div className="flex gap-4">
                <div className="flex items-center gap-2 bg-white/10 px-4 py-2 rounded-lg"><Globe className="w-5 h-5" /><span>{ipData?.ip || "..."}</span></div>
                <div className="flex items-center gap-2 bg-white/10 px-4 py-2 rounded-lg"><Lock className="w-5 h-5" /><span>{ipData?.is_proxy ? "Proxy" : "Direct"}</span></div>
             </div>
          </div>
        </div>

        <AnalysisCard title="Public IP & Geolocation" data={ipData} toolKey="ip">
           {ipLoading ? <p>Scanning...</p> : (
             <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
               {['IP', 'ISP', 'Location', 'ASN'].map((l, i) => (
                 <div key={l} className="p-3 bg-slate-50 rounded border">
                   <div className="text-xs text-slate-500 uppercase">{l}</div>
                   <div className="font-medium">{[ipData?.ip, ipData?.org, ipData?.country, ipData?.asn][i]}</div>
                 </div>
               ))}
             </div>
           )}
        </AnalysisCard>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <AnalysisCard title="WebRTC Leak Test" data={{ leaked: webrtcLeaked, publicIPs }} toolKey="webrtc">
             <div className={cn("p-4 rounded-lg border flex items-center gap-3", webrtcLeaked ? "bg-red-50 border-red-200 text-red-700" : "bg-green-50 border-green-200 text-green-700")}>
                {webrtcLeaked ? <Eye className="w-6 h-6" /> : <Shield className="w-6 h-6" />}
                <div>
                  <div className="font-bold">{webrtcLeaked ? "Leak Detected" : "No Leaks"}</div>
                  <div className="text-sm opacity-90">{webrtcLeaked ? "Real IP exposed." : "Browser secure."}</div>
                </div>
             </div>
          </AnalysisCard>

          <AnalysisCard title="Browser Fingerprint" data={fingerprint} toolKey="fingerprint">
            <div className="flex items-center gap-2 mb-2">
               <Fingerprint className="w-5 h-5 text-indigo-600" />
               <span className="font-mono text-lg font-bold">{fingerprint?.id.substring(0, 16)}...</span>
            </div>
            <p className="text-sm text-slate-500">Advertisers use this ID to track you.</p>
          </AnalysisCard>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
             <h2 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2"><Search className="w-5 h-5" /> Reverse IP Lookup</h2>
             <form onSubmit={handleLookup} className="flex gap-2 mb-4">
               <input type="text" placeholder="8.8.8.8" className="flex-1 border border-slate-300 rounded-lg px-4 py-2" value={lookupIp} onChange={(e) => setLookupIp(e.target.value)} />
               <button type="submit" className="bg-slate-900 text-white px-6 py-2 rounded-lg">Lookup</button>
             </form>
             {lookupResult && lookupResult !== "loading" && (
                <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 text-sm">
                   ISP: {lookupResult.isp} | Loc: {lookupResult.country}
                </div>
             )}
        </div>
      </main>
    </div>
  );
}