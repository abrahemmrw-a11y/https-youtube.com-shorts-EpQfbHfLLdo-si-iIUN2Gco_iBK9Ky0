import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import { Para as ParaServer, Environment } from "@getpara/server-sdk";
import { createParaEthersSigner } from "@getpara/ethers-v6-integration";
import { ethers } from "ethers";
import admin from "firebase-admin";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Firebase Admin (uses current environment credentials or service account)
if (admin.apps.length === 0) {
  admin.initializeApp();
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Middleware to verify Firebase Auth token
  const authenticate = async (req: any, res: any, next: any) => {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) return res.status(401).json({ error: "Unauthorized" });
    const idToken = authHeader.split("Bearer ")[1];
    try {
      const decodedToken = await admin.auth().verifyIdToken(idToken);
      req.user = decodedToken;
      next();
    } catch (error) {
      res.status(401).json({ error: "Invalid token" });
    }
  };

  // Para SDK initialization
  const PARA_API_KEY = process.env.PARA_API_KEY || "YOUR_PARA_API_KEY";
  const envRaw = process.env.PARA_ENVIRONMENT;
  let env: Environment = Environment.BETA;
  
  if (envRaw === 'PRODUCTION') {
    env = Environment.PRODUCTION;
  } else if (envRaw === 'BETA') {
    env = Environment.BETA;
  } else {
    env = Environment.BETA; // Default
  }
  
  const paraServer = new ParaServer(env, PARA_API_KEY);

  // API Routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Para Wallet Generation (Demo)
  app.post("/api/para/create-wallet", authenticate, async (req: any, res: any) => {
    try {
      // In a real scenario, you'd use a user's session or pre-generate
      // Here we're just showing the pattern
      // const wallet = await paraServer.createWallet(); 
      // For demo purposes, we'll return a mock address if no API key
      if (!process.env.PARA_API_KEY) {
         return res.json({ 
           address: "0x742d35Cc6634C0532925a3b844Bc454e4438f44e",
           mock: true,
           message: "Please add PARA_API_KEY to .env to use real Para SDK"
         });
      }
      
      // Real implementation would go here
      res.json({ status: "Para SDK active" });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Ethers Sign Message Example
  app.post("/api/para/sign", authenticate, async (req: any, res: any) => {
    const { message } = req.body;
    try {
       if (!process.env.PARA_API_KEY) {
          return res.json({ 
            signature: "0xMockSignature...",
            message: "Mock signature (Add PARA_API_KEY for real signing)"
          });
       }
       
       const provider = new ethers.JsonRpcProvider(process.env.RPC_URL || "https://rpc.ankr.com/eth_sepolia");
       const signer = createParaEthersSigner({ para: paraServer, provider });
       const signature = await signer.signMessage(message);
       res.json({ signature });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
