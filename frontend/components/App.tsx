"use client";
import { useEffect, useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { parseEther, formatEther } from "viem";
import { ConnectButton } from "./ConnectButton";

const ADDR = (process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || "0x0") as `0x${string}`;
const ABI = [
  { name: "create", type: "function", stateMutability: "nonpayable", inputs: [{ name: "title", type: "string" }, { name: "preview", type: "string" }, { name: "secret", type: "string" }, { name: "price", type: "uint256" }], outputs: [] },
  { name: "unlock", type: "function", stateMutability: "payable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "getContent", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ name: "creator", type: "address" }, { name: "title", type: "string" }, { name: "preview", type: "string" }, { name: "price", type: "uint256" }, { name: "unlocks", type: "uint256" }] },
  { name: "getSecret", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ type: "string" }] },
  { name: "isUnlocked", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }, { name: "u", type: "address" }], outputs: [{ type: "bool" }] },
  { name: "totalContents", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;
const fmt = (a: string) => `${a.slice(0,6)}...${a.slice(-4)}`;

export default function App() {
  const { address, isConnected } = useAccount();
  const [tab, setTab] = useState<"view"|"create">("view");
  const [viewId, setViewId] = useState("0");
  const [form, setForm] = useState({ title: "", preview: "", secret: "", price: "5" });
  const { data: total, refetch: rTotal } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalContents" });
  const { data: c, refetch: rC } = useReadContract({ address: ADDR, abi: ABI, functionName: "getContent", args: [BigInt(viewId||"0")] });
  const { data: isUnlocked, refetch: rU } = useReadContract({ address: ADDR, abi: ABI, functionName: "isUnlocked", args: c && address ? [BigInt(viewId), address] : undefined, query: { enabled: !!c && !!address } });
  const { data: secret } = useReadContract({ address: ADDR, abi: ABI, functionName: "getSecret", args: address ? [BigInt(viewId||"0")] : undefined, account: address, query: { enabled: !!isUnlocked } });
  const { writeContract, data: txHash, isPending, reset } = useWriteContract();
  const { isSuccess, isLoading: isConfirming } = useWaitForTransactionReceipt({ hash: txHash, query: { enabled: !!txHash } });
  useEffect(() => { if(!isSuccess) return; rTotal(); rC(); rU(); reset(); setForm({title:"",preview:"",secret:"",price:"5"}); setTab("view"); }, [isSuccess]); // eslint-disable-line
  const busy = isPending || isConfirming;

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col">
      <header className="border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3"><span className="text-2xl">🔓</span><span className="font-bold text-lg">Arc Paywall</span><span className="text-xs bg-amber-500/20 text-amber-400 border border-amber-500/30 px-2 py-0.5 rounded-full">{total?.toString() ?? "0"} items</span></div>
        <ConnectButton />
      </header>
      <main className="flex-1 max-w-xl mx-auto w-full px-4 py-8 space-y-6">
        <div className="text-center"><h1 className="text-4xl font-extrabold bg-gradient-to-br from-amber-400 to-orange-500 bg-clip-text text-transparent">Paywall 🔓</h1><p className="text-gray-400 text-sm mt-1">Sell access to secret content with USDC</p></div>
        {busy && <div className="text-center text-sm text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-xl py-3 animate-pulse">{isPending ? "Confirm in wallet..." : "Processing..."}</div>}
        <div className="flex gap-2">{(["view","create"] as const).map(t => <button key={t} onClick={() => setTab(t)} className={`flex-1 py-2 rounded-xl text-sm font-semibold capitalize transition-all ${tab===t?"bg-amber-500 text-black":"bg-gray-800 text-gray-400 hover:bg-gray-700"}`}>{t==="create"?"Sell Content":"Browse"}</button>)}</div>
        {tab === "create" && <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
          <div className="space-y-1"><label className="text-xs text-gray-500 uppercase tracking-wider">Title</label><input value={form.title} onChange={e=>setForm(f=>({...f,title:e.target.value}))} placeholder="Secret recipe" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-amber-500" /></div>
          <div className="space-y-1"><label className="text-xs text-gray-500 uppercase tracking-wider">Public Preview</label><input value={form.preview} onChange={e=>setForm(f=>({...f,preview:e.target.value}))} placeholder="A teaser everyone can see" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-amber-500" /></div>
          <div className="space-y-1"><label className="text-xs text-gray-500 uppercase tracking-wider">Secret (revealed after payment)</label><textarea value={form.secret} onChange={e=>setForm(f=>({...f,secret:e.target.value}))} rows={3} placeholder="The full content / link / code" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-amber-500 resize-none" /></div>
          <div className="space-y-1"><label className="text-xs text-gray-500 uppercase tracking-wider">Price (USDC)</label><input value={form.price} onChange={e=>setForm(f=>({...f,price:e.target.value}))} type="number" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-amber-500" /></div>
          <button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"create",args:[form.title,form.preview,form.secret,parseEther(form.price||"0")]})} disabled={!isConnected||busy||!form.title||!form.secret} className="w-full py-3 font-bold rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-black hover:opacity-90 disabled:opacity-40">{busy?"...":"Publish 🔓"}</button>
        </div>}
        {tab === "view" && <div className="space-y-4">
          <input value={viewId} onChange={e=>setViewId(e.target.value)} placeholder="Content ID" type="number" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-amber-500" />
          {c && <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
            <div className="flex justify-between items-start"><div><h3 className="font-bold text-lg">{c[1]}</h3><p className="text-xs text-gray-500">by {fmt(c[0])} · {c[4].toString()} unlocks</p></div><span className="text-amber-400 font-bold">{formatEther(c[3])} USDC</span></div>
            <p className="text-sm text-gray-400 italic">"{c[2]}"</p>
            {isUnlocked ? <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-4"><div className="text-xs text-green-400 mb-1">🔓 Unlocked content:</div><div className="text-sm text-gray-200 break-words">{secret || "Loading..."}</div></div> : <button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"unlock",args:[BigInt(viewId)],value:c[3]})} disabled={!isConnected||busy} className="w-full py-3 bg-amber-500 text-black font-bold rounded-xl hover:bg-amber-400 disabled:opacity-40">{!isConnected?"Connect Wallet":busy?"...":`Unlock for ${formatEther(c[3])} USDC`}</button>}
          </div>}
        </div>}
      </main>
      <footer className="border-t border-gray-800 py-4 text-center text-gray-600 text-xs">Built on <a href="https://arc.network" target="_blank" rel="noopener noreferrer" className="text-amber-400 hover:underline">Arc Network</a></footer>
    </div>
  );
}
