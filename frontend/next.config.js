/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    domains: ["localhost", "agentx-autonomous-multi-agent-ai-system.onrender.com"],
  },
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL ?? "https://agentx-autonomous-multi-agent-ai-system.onrender.com/api/v1",
    NEXT_PUBLIC_WS_URL: process.env.NEXT_PUBLIC_WS_URL ?? "wss://agentx-autonomous-multi-agent-ai-system.onrender.com",
  },
};

module.exports = nextConfig;
