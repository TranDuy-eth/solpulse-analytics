import {
  Connection,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction
} from '@solana/web3.js';
import { getCached, setCached } from './cache';

const PRIMARY_RPC = process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';
const FALLBACK_RPC = 'https://solana-rpc.publicnode.com';
const MEMO_PROGRAM_ID = new PublicKey('MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr');

export interface SolanaTelemetry {
  tps: number;
  epoch: number;
  epochProgressPct: number;
  slot: number;
  network: 'Solana Mainnet-Beta';
  updatedAt: string;
}

export function isValidSolanaAddress(address: string): boolean {
  try {
    const pk = new PublicKey(address.trim());
    return Boolean(pk.toBase58());
  } catch {
    return false;
  }
}

async function withRpcFallback<T>(fn: (connection: Connection) => Promise<T>): Promise<T> {
  const endpoints = PRIMARY_RPC === FALLBACK_RPC ? [PRIMARY_RPC] : [PRIMARY_RPC, FALLBACK_RPC];
  let lastError: unknown = null;
  for (const endpoint of endpoints) {
    try {
      const connection = new Connection(endpoint, 'confirmed');
      return await fn(connection);
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError instanceof Error ? lastError : new Error('All Solana RPC endpoints failed');
}

export async function fetchSolanaNetworkTelemetry(): Promise<SolanaTelemetry> {
  const cacheKey = 'rpc:telemetry';
  const cached = getCached<SolanaTelemetry>(cacheKey);
  if (cached) return cached;

  try {
    const telemetry = await withRpcFallback(async (connection) => {
      const [epochInfo, samples] = await Promise.all([
        connection.getEpochInfo('confirmed'),
        connection.getRecentPerformanceSamples(5)
      ]);

      const validSamples = samples.filter((s) => s.samplePeriodSecs > 0 && s.numTransactions > 0);
      const avgTps =
        validSamples.length > 0
          ? Math.round(
              validSamples.reduce(
                (acc, s) => acc + s.numTransactions / s.samplePeriodSecs,
                0
              ) / validSamples.length
            )
          : 0;

      const epochProgressPct =
        epochInfo.slotsInEpoch > 0
          ? Number(((epochInfo.slotIndex / epochInfo.slotsInEpoch) * 100).toFixed(1))
          : 0;

      return {
        tps: avgTps,
        epoch: epochInfo.epoch,
        epochProgressPct,
        slot: epochInfo.absoluteSlot,
        network: 'Solana Mainnet-Beta' as const,
        updatedAt: new Date().toISOString()
      };
    });

    setCached(cacheKey, telemetry, 20_000);
    return telemetry;
  } catch {
    return {
      tps: 0,
      epoch: 0,
      epochProgressPct: 0,
      slot: 0,
      network: 'Solana Mainnet-Beta',
      updatedAt: new Date().toISOString()
    };
  }
}

export async function buildPublishMemoTransaction(
  payerAddress: string,
  memoText: string
): Promise<string> {
  const payer = new PublicKey(payerAddress);
  const safeMemo = memoText.slice(0, 480);

  return withRpcFallback(async (connection) => {
    const { blockhash } = await connection.getLatestBlockhash('confirmed');
    const tx = new Transaction({ feePayer: payer, recentBlockhash: blockhash });
    tx.add(
      new TransactionInstruction({
        keys: [{ pubkey: payer, isSigner: true, isWritable: true }],
        programId: MEMO_PROGRAM_ID,
        data: Buffer.from(safeMemo, 'utf8')
      })
    );
    return tx.serialize({ requireAllSignatures: false, verifySignatures: false }).toString('base64');
  });
}

export async function buildTipOrBookmarkTransaction(
  payerAddress: string,
  recipientAddress: string,
  solAmount: number,
  memoText: string
): Promise<string> {
  const payer = new PublicKey(payerAddress);
  const safeMemo = memoText.slice(0, 480);

  return withRpcFallback(async (connection) => {
    const { blockhash } = await connection.getLatestBlockhash('confirmed');
    const tx = new Transaction({ feePayer: payer, recentBlockhash: blockhash });

    if (solAmount > 0 && isValidSolanaAddress(recipientAddress)) {
      const recipient = new PublicKey(recipientAddress);
      if (!recipient.equals(payer)) {
        tx.add(
          SystemProgram.transfer({
            fromPubkey: payer,
            toPubkey: recipient,
            lamports: Math.round(solAmount * LAMPORTS_PER_SOL)
          })
        );
      }
    }

    tx.add(
      new TransactionInstruction({
        keys: [{ pubkey: payer, isSigner: true, isWritable: true }],
        programId: MEMO_PROGRAM_ID,
        data: Buffer.from(safeMemo, 'utf8')
      })
    );

    return tx.serialize({ requireAllSignatures: false, verifySignatures: false }).toString('base64');
  });
}
