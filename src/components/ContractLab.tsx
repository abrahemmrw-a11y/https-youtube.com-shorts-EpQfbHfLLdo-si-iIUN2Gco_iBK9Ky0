import { useState } from 'react';
import { useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { Loader2, CheckCircle, AlertCircle } from 'lucide-react';

const ABI = [
  {
    "constant": true,
    "inputs": [{ "name": "_owner", "type": "address" }],
    "name": "balanceOf",
    "outputs": [{ "name": "balance", "type": "uint256" }],
    "type": "function"
  },
  {
    "constant": false,
    "inputs": [{ "name": "_to", "type": "address" }, { "name": "_value", "type": "uint256" }],
    "name": "transfer",
    "outputs": [{ "name": "success", "type": "bool" }],
    "type": "function"
  }
] as const;

export function ContractLab() {
  const [address, setAddress] = useState('');
  const [contractAddress, setContractAddress] = useState('0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48'); // USDC
  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('');

  const { data: balance, isLoading: isReading } = useReadContract({
    address: contractAddress as `0x${string}`,
    abi: ABI,
    functionName: 'balanceOf',
    args: [address as `0x${string}`],
    query: { enabled: !!address && /^0x[a-fA-F0-9]{40}$/.test(address) }
  });

  const { writeContract, data: hash, isPending, error: writeError } = useWriteContract();
  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({ hash });

  const handleTransfer = () => {
    if (!recipient || !amount) return;
    writeContract({
      address: contractAddress as `0x${string}`,
      abi: ABI,
      functionName: 'transfer',
      args: [recipient as `0x${string}`, BigInt(amount)],
    } as any);
  };

  return (
    <div className="border border-black bg-white p-8 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
      <h2 className="font-serif italic text-4xl mb-8">Contract Lab</h2>
      <div className="space-y-8">
        {/* Read Section */}
        <div className="border-b border-gray-200 pb-8">
          <label className="block font-mono text-[10px] uppercase mb-4 opacity-50">Read: BalanceOf</label>
          <input value={address} onChange={(e) => setAddress(e.target.value)} className="w-full border border-black p-3 font-mono text-sm outline-none mb-2" placeholder="Owner address" />
          <div className="p-3 bg-gray-100 font-mono text-xs">
            {isReading ? <Loader2 className="animate-spin" size={14} /> : `Balance: ${balance?.toString() || '0'}`}
          </div>
        </div>

        {/* Write Section */}
        <div>
          <label className="block font-mono text-[10px] uppercase mb-4 opacity-50">Write: Transfer</label>
          <div className="space-y-2">
            <input value={recipient} onChange={(e) => setRecipient(e.target.value)} className="w-full border border-black p-3 font-mono text-sm outline-none" placeholder="Recipient address" />
            <input value={amount} onChange={(e) => setAmount(e.target.value)} className="w-full border border-black p-3 font-mono text-sm outline-none" placeholder="Amount (raw)" />
            <button 
              onClick={handleTransfer}
              disabled={isPending || isConfirming}
              className="w-full bg-black text-white py-4 font-mono text-xs font-bold uppercase tracking-widest hover:opacity-80 transition-opacity disabled:opacity-50"
            >
              {isPending ? "Confirming in Wallet..." : isConfirming ? "Waiting for blocks..." : "Send Transfer"}
            </button>
          </div>
          
          {/* Status Feedback */}
          {hash && <div className="mt-4 p-2 text-[10px] font-mono bg-blue-50 text-blue-700 truncate">Tx: {hash}</div>}
          {isConfirmed && <div className="mt-2 text-[10px] text-green-600 flex items-center gap-1"><CheckCircle size={12} /> Transaction Confirmed</div>}
          {writeError && <div className="mt-2 text-[10px] text-red-600 flex items-center gap-1"><AlertCircle size={12} /> {writeError.message}</div>}
        </div>
      </div>
    </div>
  );
}
